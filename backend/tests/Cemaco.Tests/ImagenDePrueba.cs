using System.Buffers.Binary;
using System.Text;
using SkiaSharp;

namespace Cemaco.Tests;

/// <summary>Crea las imágenes en memoria, para no guardar archivos en el repositorio.</summary>
internal static class ImagenDePrueba
{
    /// <summary>La mitad izquierda es roja y la derecha azul, para notar si se giró.</summary>
    public static byte[] Crear(
        int ancho = 40, int alto = 20, SKEncodedImageFormat formato = SKEncodedImageFormat.Jpeg)
    {
        using var bitmap = new SKBitmap(ancho, alto);
        using var lienzo = new SKCanvas(bitmap);
        lienzo.Clear(SKColors.Blue);
        lienzo.DrawRect(0, 0, ancho / 2, alto, new SKPaint { Color = SKColors.Red });
        using var imagen = SKImage.FromBitmap(bitmap);
        return imagen.Encode(formato, 100).ToArray();
    }

    /// <summary>Un JPG como el de un celular: con el giro anotado en los metadatos y un texto dentro de ellos.</summary>
    public static byte[] CrearConMetadatos(ushort giro, string texto)
    {
        // Formato TIFF: cabecera, una sola entrada (0x0112, orientación) y después el texto.
        byte[] exif =
        [
            .. "Exif\0\0MM"u8, 0, 42, 0, 0, 0, 8, 0, 1,
            0x01, 0x12, 0, 3, 0, 0, 0, 1, 0, (byte)giro, 0, 0,
            0, 0, 0, 0,
            .. Encoding.ASCII.GetBytes(texto),
        ];
        var segmento = new byte[4];
        BinaryPrimitives.WriteUInt16BigEndian(segmento, 0xFFE1);
        BinaryPrimitives.WriteUInt16BigEndian(segmento.AsSpan(2), (ushort)(exif.Length + 2));

        var jpg = Crear();
        return [.. jpg[..2], .. segmento, .. exif, .. jpg[2..]];
    }
}
