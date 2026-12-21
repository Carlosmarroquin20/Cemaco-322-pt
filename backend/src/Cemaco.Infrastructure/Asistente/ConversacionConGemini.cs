using System.Text.Json;
using Cemaco.Application.Asistente;
using Google.GenAI;
using Google.GenAI.Types;
using Microsoft.Extensions.Logging;

namespace Cemaco.Infrastructure.Asistente;

internal sealed class ConversacionConGemini(
    Client cliente,
    string instrucciones,
    IReadOnlyList<MensajeDelChat> mensajes,
    IReadOnlyList<Herramienta> herramientas,
    ILogger registro) : IConversacionConElModelo
{
    // Gemini exige devolver cada turno tal como llegó, con sus firmas de razonamiento: por eso se guarda entero.
    private readonly List<Content> _contenidos =
    [
        .. mensajes.Select(mensaje => new Content
        {
            Role = mensaje.Rol == MensajeDelChat.Cliente ? "user" : "model",
            Parts = [new Part { Text = mensaje.Texto }],
        }),
    ];

    private readonly GenerateContentConfig _configuracion = new()
    {
        SystemInstruction = new Content { Parts = [new Part { Text = instrucciones }] },
        Tools =
        [
            new Tool
            {
                FunctionDeclarations =
                [
                    .. herramientas.Select(herramienta => new FunctionDeclaration
                    {
                        Name = herramienta.Nombre,
                        Description = herramienta.Descripcion,
                        ParametersJsonSchema = herramienta.Parametros,
                    }),
                ],
            },
        ],
        // Incluye lo que razona. Alcanza para una respuesta de AsistenteService.RespuestaMaxima caracteres.
        MaxOutputTokens = 2048,
        ThinkingConfig = new ThinkingConfig { ThinkingLevel = ThinkingLevel.Low },
    };

    public async Task<TurnoDelModelo> ContinuarAsync(
        IReadOnlyList<ResultadoDeHerramienta> resultados, CancellationToken cancelacion)
    {
        if (resultados.Count > 0)
        {
            _contenidos.Add(new Content
            {
                Role = "user",
                Parts =
                [
                    .. resultados.Select(resultado => new Part
                    {
                        FunctionResponse = new FunctionResponse
                        {
                            Id = resultado.Llamada.Id,
                            Name = resultado.Llamada.Nombre,
                            Response = new() { ["output"] = resultado.Resultado },
                        },
                    }),
                ],
            });
        }

        GenerateContentResponse respuesta;
        try
        {
            respuesta = await cliente.Models.GenerateContentAsync(
                ModeloGemini.Modelo, _contenidos, _configuracion, cancelacion);
        }
        catch (Exception error) when (
            error is ApiException or HttpRequestException
            || (error is TaskCanceledException && !cancelacion.IsCancellationRequested))
        {
            // Sin el mensaje: podría repetir parte de la conversación.
            registro.LogWarning("Gemini no respondió: {Tipo}", error.GetType().Name);
            throw new AsistenteNoDisponibleException(error);
        }

        var contenido = respuesta.Candidates?.FirstOrDefault()?.Content;
        if (contenido is not null)
        {
            _contenidos.Add(contenido);
        }

        var partes = contenido?.Parts ?? [];
        var texto = string.Concat(partes.Where(parte => parte.Thought != true).Select(parte => parte.Text));
        var llamadas = partes
            .Where(parte => parte.FunctionCall is not null)
            .Select(parte => new LlamadaAHerramienta(
                parte.FunctionCall!.Id,
                parte.FunctionCall.Name ?? "",
                JsonSerializer.SerializeToElement(parte.FunctionCall.Args ?? new())))
            .ToList();
        return new(string.IsNullOrWhiteSpace(texto) ? null : texto, llamadas, ModeloGemini.Costo(respuesta.UsageMetadata));
    }
}
