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
    public const int TotalCaracteresMaximos = 6000;

    /// <summary>En dólares. El día se cuenta en UTC: empieza a las 6 de la tarde en Guatemala.</summary>
    public const decimal TopeDiario = 1m;

    // Cada turno es una llamada pagada al modelo. Sin límite, podría pedir herramientas sin terminar nunca.
    private const int TurnosMaximos = 4;

    // El tope se revisa antes de pagar cada turno: con pocas consultas a la vez, solo se puede pasar por centavos.
    private static readonly SemaphoreSlim Concurrencia = new(8, 8);
    private static readonly TimeSpan EsperaDeConcurrencia = TimeSpan.FromSeconds(10);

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

        if (!await Concurrencia.WaitAsync(EsperaDeConcurrencia, cancelacion))
        {
            throw new AsistenteOcupadoException();
        }

        try
        {
            // Se vuelve a verificar tras adquirir turno para frenar ráfagas paralelas cerca del tope diario.
            if (!await EstaDisponibleAsync(cancelacion))
            {
                throw new AsistenteNoDisponibleException();
            }

            var herramientas = new HerramientasDelAsistente(productos, carrito);
            var conversacion = modelo.Iniciar(
                await PrepararInstruccionesAsync(consulta.ProductoId, cancelacion),
                consulta.Mensajes,
                HerramientasDelAsistente.Lista);

            IReadOnlyList<ResultadoDeHerramienta> resultados = [];
            for (var turno = 0; turno < TurnosMaximos; turno++)
            {
                if (turno > 0 && !await EstaDisponibleAsync(cancelacion))
                {
                    return Responder(null, herramientas);
                }

                var respuesta = await conversacion.ContinuarAsync(resultados, cancelacion);
                // Sin cancelación: si el cliente cierra la página, el turno ya se pagó y debe contar.
                await gastos.SumarAsync(Hoy(), respuesta.Dolares, CancellationToken.None);
                if (respuesta.Llamadas.Count == 0)
                {
                    return Responder(respuesta.Texto, herramientas);
                }

                resultados = await herramientas.EjecutarAsync(respuesta.Llamadas, cancelacion);
            }

            return Responder(null, herramientas);
        }
        finally
        {
            Concurrencia.Release();
        }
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

    private static RespuestaDelAsistente Responder(string? texto, HerramientasDelAsistente herramientas)
    {
        // El navegador la devuelve en los mensajes siguientes, que no aceptan caracteres invisibles ni más que esto.
        texto = string.Concat((texto ?? "").EnumerateRunes().Where(caracter => !EsInvisible(caracter))).Trim();
        texto = texto.Length == 0 ? SinRespuesta : texto;
        return new(
            texto.Length > RespuestaMaxima ? texto[..RespuestaMaxima] : texto,
            herramientas.Propuesta,
            herramientas.AbrirProductoId,
            herramientas.Reclamo);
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

        var totalCaracteres = 0;
        string? rolAnterior = null;
        foreach (var mensaje in consulta.Mensajes)
        {
            if (string.IsNullOrWhiteSpace(mensaje.Texto))
            {
                throw new ValidationException("Hay un mensaje vacío.");
            }

            if (mensaje.Rol == rolAnterior)
            {
                throw new ValidationException("Los mensajes deben alternar entre cliente y asistente.");
            }

            rolAnterior = mensaje.Rol;

            if (mensaje.Rol == MensajeDelChat.Cliente && mensaje.Texto.Length > MensajeMaximo)
            {
                throw new ValidationException($"Cada mensaje acepta hasta {MensajeMaximo} caracteres.");
            }

            totalCaracteres += mensaje.Texto.Length;
            if (totalCaracteres > TotalCaracteresMaximos)
            {
                throw new ValidationException($"La conversación acepta hasta {TotalCaracteresMaximos} caracteres en total.");
            }

            if (mensaje.Texto.EnumerateRunes().Any(EsInvisible))
            {
                throw new ValidationException("El mensaje tiene caracteres que no se permiten.");
            }
        }
    }

    // Bloquea caracteres de control, etiquetas invisibles (U+E0000..U+E007F), selectores suplementarios
    // (U+E0100..U+E01EF), espacios de ancho cero/BOM y controles bidireccionales usados para ocultar texto.
    private static bool EsInvisible(Rune caracter) =>
        (Rune.IsControl(caracter) && caracter.Value is not ('\n' or '\r' or '\t'))
        || caracter.Value is 0x200B or 0xFEFF
        || caracter.Value is >= 0x202A and <= 0x202E
        || caracter.Value is >= 0x2066 and <= 0x2069
        || caracter.Value is >= 0xE0000 and <= 0xE007F
        || caracter.Value is >= 0xE0100 and <= 0xE01EF;
}
