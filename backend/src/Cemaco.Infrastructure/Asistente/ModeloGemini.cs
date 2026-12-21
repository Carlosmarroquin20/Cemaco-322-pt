using Cemaco.Application.Asistente;
using Google.GenAI;
using Google.GenAI.Types;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace Cemaco.Infrastructure.Asistente;

internal sealed class ModeloGemini(IOptions<AsistenteOptions> opciones, ILogger<ModeloGemini> registro)
    : IModeloDelAsistente, IDisposable
{
    public const string Modelo = "gemini-3.5-flash-lite";

    // Dólares por millón de tokens, de https://ai.google.dev/gemini-api/docs/pricing. La salida incluye lo que el
    // modelo razona antes de responder.
    private const decimal PrecioDeEntrada = 0.30m;
    private const decimal PrecioDeSalida = 2.50m;

    private readonly Client? _cliente = string.IsNullOrWhiteSpace(opciones.Value.LlaveApi)
        ? null
        // vertexAI explícito: si no, el SDK decide por variables de entorno.
        : new Client(vertexAI: false, apiKey: opciones.Value.LlaveApi, httpOptions: new HttpOptions { Timeout = 15_000 });

    public bool Configurado => _cliente is not null;

    public IConversacionConElModelo Iniciar(
        string instrucciones, IReadOnlyList<MensajeDelChat> mensajes, IReadOnlyList<Herramienta> herramientas) =>
        new ConversacionConGemini(
            _cliente ?? throw new AsistenteNoDisponibleException(), instrucciones, mensajes, herramientas, registro);

    public static decimal Costo(GenerateContentResponseUsageMetadata? uso) =>
        uso is null
            ? 0m
            : ((uso.PromptTokenCount ?? 0) * PrecioDeEntrada
                + ((uso.CandidatesTokenCount ?? 0) + (uso.ThoughtsTokenCount ?? 0)) * PrecioDeSalida) / 1_000_000m;

    public void Dispose() => _cliente?.Dispose();
}
