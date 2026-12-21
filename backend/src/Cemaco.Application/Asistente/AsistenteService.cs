using System.ComponentModel.DataAnnotations;
using System.Text;
using System.Text.Json;
using Cemaco.Application.Carrito;
using Cemaco.Application.Productos;

namespace Cemaco.Application.Asistente;

public sealed class AsistenteService(
    IModeloDelAsistente modelo,
    IGastoDelAsistenteRepository gastos,
    ProductoService productos,
    CarritoService carrito,
    TimeProvider reloj)
{
    public const int MensajesMaximos = 12;
    public const int MensajeMaximo = 500;
    public const int RespuestaMaxima = 2000;

    /// <summary>En dólares. El día se cuenta en UTC: empieza a las 6 de la tarde en Guatemala.</summary>
    public const decimal TopeDiario = 1m;

    // Cada turno es una llamada pagada al modelo. Sin límite, podría pedir herramientas sin terminar nunca.
    private const int TurnosMaximos = 4;

    private const string SinRespuesta = "No pude completar la respuesta. ¿Me cuentas un poco más de lo que buscas?";

    public async Task<EstadoDelAsistente> VerEstadoAsync(CancellationToken cancelacion) =>
        new(await EstaDisponibleAsync(cancelacion));

    public async Task<RespuestaDelAsistente> ResponderAsync(
        ConsultaAlAsistente consulta, CancellationToken cancelacion)
    {
        Validar(consulta);
        if (!await EstaDisponibleAsync(cancelacion))
        {
            throw new AsistenteNoDisponibleException();
        }

        if (RespuestasRapidas.IntentarResponder(consulta.Mensajes[^1].Texto) is { } rapida)
        {
            return new(rapida, null, null);
        }

        var herramientas = new HerramientasDelAsistente(productos, carrito);
        var conversacion = modelo.Iniciar(
            await PrepararInstruccionesAsync(consulta.ProductoId, cancelacion),
            consulta.Mensajes,
            HerramientasDelAsistente.Lista);

        IReadOnlyList<ResultadoDeHerramienta> resultados = [];
        for (var turno = 0; turno < TurnosMaximos; turno++)
        {
            var respuesta = await conversacion.ContinuarAsync(resultados, cancelacion);
            // Sin cancelación: si el cliente cierra la página, el turno ya se pagó y debe contar.
            await gastos.SumarAsync(Hoy(), respuesta.Dolares, CancellationToken.None);
            if (respuesta.Llamadas.Count == 0)
            {
                return Responder(respuesta.Texto, herramientas.Propuesta, herramientas.AbrirProductoId);
            }

            resultados = await herramientas.EjecutarAsync(respuesta.Llamadas, cancelacion);
        }

        return Responder(null, herramientas.Propuesta, herramientas.AbrirProductoId);
    }

    private async Task<bool> EstaDisponibleAsync(CancellationToken cancelacion) =>
        modelo.Configurado && await gastos.TotalDelDiaAsync(Hoy(), cancelacion) < TopeDiario;

    private DateOnly Hoy() => DateOnly.FromDateTime(reloj.GetUtcNow().UtcDateTime);

    private async Task<string> PrepararInstruccionesAsync(Guid? productoId, CancellationToken cancelacion)
    {
        if (productoId is not { } id || await productos.BuscarProductoDeTiendaAsync(id, cancelacion) is not { } producto)
        {
            return Instrucciones.Base;
        }

        // En JSON, para que un nombre con comillas o saltos de línea no se confunda con las instrucciones.
        var visto = JsonSerializer.Serialize(
            new { producto.Id, producto.Nombre, producto.Precio }, JsonSerializerOptions.Web);
        return $"{Instrucciones.Base}\nEl cliente está viendo este producto: {visto}";
    }

    private static RespuestaDelAsistente Responder(
        string? texto, CarritoRevisado? propuesta, Guid? abrirProductoId)
    {
        texto = string.IsNullOrWhiteSpace(texto) ? SinRespuesta : texto.Trim();
        // El navegador la devuelve en los mensajes siguientes, que no aceptan más que esto.
        return new(
            texto.Length > RespuestaMaxima ? texto[..RespuestaMaxima] : texto,
            propuesta,
            abrirProductoId);
    }

    /// <summary>Los atributos ya revisaron la forma; esto depende del rol o del contenido.</summary>
    private static void Validar(ConsultaAlAsistente consulta)
    {
        // Los atributos no revisan que un elemento de la lista sea null.
        if (consulta.Mensajes.Any(mensaje => mensaje is null))
        {
            throw new ValidationException("Hay un mensaje vacío.");
        }

        if (consulta.Mensajes[^1].Rol != MensajeDelChat.Cliente)
        {
            throw new ValidationException("El último mensaje debe ser del cliente.");
        }

        foreach (var mensaje in consulta.Mensajes)
        {
            if (string.IsNullOrWhiteSpace(mensaje.Texto))
            {
                throw new ValidationException("Hay un mensaje vacío.");
            }

            if (mensaje.Rol == MensajeDelChat.Cliente && mensaje.Texto.Length > MensajeMaximo)
            {
                throw new ValidationException($"Cada mensaje acepta hasta {MensajeMaximo} caracteres.");
            }

            if (mensaje.Texto.EnumerateRunes().Any(EsInvisible))
            {
                throw new ValidationException("El mensaje tiene caracteres que no se permiten.");
            }
        }
    }

    // Los caracteres de etiqueta (U+E0000 a U+E007F) no se ven, pero el modelo los lee: sirven para esconder
    // instrucciones dentro de un texto que parece inocente.
    private static bool EsInvisible(Rune caracter) =>
        (Rune.IsControl(caracter) && caracter.Value is not ('\n' or '\r' or '\t'))
        || caracter.Value is >= 0xE0000 and <= 0xE007F;
}
