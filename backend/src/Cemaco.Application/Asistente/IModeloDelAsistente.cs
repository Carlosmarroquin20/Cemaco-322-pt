using System.Text.Json;

namespace Cemaco.Application.Asistente;

/// <summary>El modelo de lenguaje, sin atarse a un proveedor. Las pruebas usan uno falso y no gastan.</summary>
public interface IModeloDelAsistente
{
    /// <summary>Falso si no hay llave de API: la tienda sigue funcionando sin asistente.</summary>
    bool Configurado { get; }

    IConversacionConElModelo Iniciar(
        string instrucciones, IReadOnlyList<MensajeDelChat> mensajes, IReadOnlyList<Herramienta> herramientas);
}

/// <summary>Guarda lo que el proveedor necesite entre un turno y otro, como sus firmas de razonamiento.</summary>
public interface IConversacionConElModelo
{
    /// <param name="resultados">Las respuestas a las herramientas que pidió el turno anterior; vacío al empezar.</param>
    /// <param name="cancelacion"></param>
    Task<TurnoDelModelo> ContinuarAsync(
        IReadOnlyList<ResultadoDeHerramienta> resultados, CancellationToken cancelacion);
}

// Parametros es el esquema JSON de los argumentos.
public sealed record Herramienta(string Nombre, string Descripcion, JsonElement Parametros);

public sealed record LlamadaAHerramienta(string? Id, string Nombre, JsonElement Argumentos);

public sealed record ResultadoDeHerramienta(LlamadaAHerramienta Llamada, JsonElement Resultado);

// Texto queda vacío si el modelo solo pidió herramientas o no quiso responder. Dolares es lo que costó el turno.
public sealed record TurnoDelModelo(string? Texto, IReadOnlyList<LlamadaAHerramienta> Llamadas, decimal Dolares);
