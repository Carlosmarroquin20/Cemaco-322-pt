namespace Cemaco.Infrastructure.Asistente;

internal sealed class AsistenteOptions
{
    /// <summary>Opcional: sin ella, el asistente aparece como no disponible y la tienda sigue igual.</summary>
    public string LlaveApi { get; init; } = "";
}
