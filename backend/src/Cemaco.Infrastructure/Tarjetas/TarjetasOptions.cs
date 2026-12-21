namespace Cemaco.Infrastructure.Tarjetas;

internal sealed class TarjetasOptions
{
    public const int BytesDeLaLlave = 32;

    /// <summary>En base64. Si se cambia, las tarjetas ya emitidas dejan de servir.</summary>
    public string Llave { get; init; } = "";

    public bool EsValida() =>
        Convert.TryFromBase64String(Llave, new byte[Llave.Length], out var bytes) && bytes == BytesDeLaLlave;
}
