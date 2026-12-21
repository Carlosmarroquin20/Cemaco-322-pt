using System.ComponentModel.DataAnnotations;
using Cemaco.Application.Productos;
using SkiaSharp;

namespace Cemaco.Infrastructure.Productos;

internal sealed class ConversorDeImagenes : IConversorDeImagenes
{
    private const int PixelesMaximos = 25_000_000;
    private const int LadoCompleta = 1600;
    // El doble de lo que mide en la tarjeta, para que se vea nítida en pantallas de alta densidad.
    private const int LadoMiniatura = 480;
    private const int Calidad = 80;

    // De una en una: abrir una imagen de 25 megapíxeles ocupa unos 100 MB.
    private readonly SemaphoreSlim _turno = new(1);

    public async Task<ImagenConvertida> ConvertirAsync(byte[] original, CancellationToken cancelacion)
    {
        // SkiaSharp usa código nativo y reconoce muchos formatos. Aquí solo le llegan los tres aceptados.
        if (!TieneFirmaAceptada(original))
        {
            throw new ValidationException("Solo se aceptan imágenes JPG, PNG o WebP.");
        }

        await _turno.WaitAsync(cancelacion);
        try
        {
            return Convertir(original);
        }
        finally
        {
            _turno.Release();
        }
    }

    private static bool TieneFirmaAceptada(ReadOnlySpan<byte> archivo)
    {
        ReadOnlySpan<byte> jpg = [0xFF, 0xD8, 0xFF];
        ReadOnlySpan<byte> png = [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A];

        return archivo.StartsWith(jpg)
            || archivo.StartsWith(png)
            || (archivo.Length > 12 && archivo.StartsWith("RIFF"u8) && archivo[8..].StartsWith("WEBP"u8));
    }

    private static ImagenConvertida Convertir(byte[] original)
    {
        using var datos = SKData.CreateCopy(original);
        using var codec = SKCodec.Create(datos) ?? throw Danada();

        // Antes de abrirla: un archivo de pocos KB puede declarar dimensiones que ocupen varios GB.
        var (ancho, alto) = (codec.Info.Width, codec.Info.Height);
        if (ancho <= 0 || alto <= 0)
        {
            throw Danada();
        }

        if ((long)ancho * alto > PixelesMaximos)
        {
            throw new ValidationException("La imagen acepta hasta 25 megapíxeles.");
        }

        var alfa = codec.Info.AlphaType == SKAlphaType.Opaque ? SKAlphaType.Opaque : SKAlphaType.Premul;
        using var srgb = SKColorSpace.CreateSrgb();
        using var abierta = new SKBitmap(new SKImageInfo(ancho, alto, SKImageInfo.PlatformColorType, alfa, srgb));
        // SKBitmap.Decode es más corto, pero acepta un archivo cortado y rellena lo que falta.
        if (codec.GetPixels(abierta.Info, abierta.GetPixels()) != SKCodecResult.Success)
        {
            throw Danada();
        }

        return new(
            Dibujar(abierta, codec.EncodedOrigin, LadoCompleta),
            Dibujar(abierta, codec.EncodedOrigin, LadoMiniatura));
    }

    private static byte[] Dibujar(SKBitmap abierta, SKEncodedOrigin origen, int ladoMaximo)
    {
        // Los celulares guardan la foto acostada y anotan el giro en los metadatos, que aquí se pierden.
        var acostada = origen >= SKEncodedOrigin.LeftTop;
        var (ancho, alto) = acostada ? (abierta.Height, abierta.Width) : (abierta.Width, abierta.Height);
        var escala = Math.Min(1f, (float)ladoMaximo / Math.Max(ancho, alto));

        using var lienzo = SKSurface.Create(abierta.Info.WithSize(
            Math.Max(1, (int)MathF.Round(ancho * escala)),
            Math.Max(1, (int)MathF.Round(alto * escala)))) ?? throw Danada();
        lienzo.Canvas.Scale(escala);
        lienzo.Canvas.Concat(Enderezar(origen, ancho, alto));
        lienzo.Canvas.DrawBitmap(abierta, 0, 0, new SKSamplingOptions(SKFilterMode.Linear, SKMipmapMode.Linear));

        using var final = lienzo.Snapshot();
        using var webp = final.Encode(SKEncodedImageFormat.Webp, Calidad) ?? throw Danada();
        return webp.ToArray();
    }

    // Las ocho posiciones que define EXIF: cuatro giros, con y sin espejo.
    private static SKMatrix Enderezar(SKEncodedOrigin origen, int ancho, int alto) => origen switch
    {
        SKEncodedOrigin.TopRight => new(-1, 0, ancho, 0, 1, 0, 0, 0, 1),
        SKEncodedOrigin.BottomRight => new(-1, 0, ancho, 0, -1, alto, 0, 0, 1),
        SKEncodedOrigin.BottomLeft => new(1, 0, 0, 0, -1, alto, 0, 0, 1),
        SKEncodedOrigin.LeftTop => new(0, 1, 0, 1, 0, 0, 0, 0, 1),
        SKEncodedOrigin.RightTop => new(0, -1, ancho, 1, 0, 0, 0, 0, 1),
        SKEncodedOrigin.RightBottom => new(0, -1, ancho, -1, 0, alto, 0, 0, 1),
        SKEncodedOrigin.LeftBottom => new(0, 1, 0, -1, 0, alto, 0, 0, 1),
        _ => SKMatrix.Identity,
    };

    private static ValidationException Danada() => new("La imagen está dañada.");
}
