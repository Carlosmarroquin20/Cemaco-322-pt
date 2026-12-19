using System.Buffers.Binary;
using System.ComponentModel.DataAnnotations;
using System.Text;
using Cemaco.Application.Productos;
using Microsoft.Extensions.DependencyInjection;
using SkiaSharp;

namespace Cemaco.Tests;

public class ConversorDeImagenesTests(ApiSinBase api) : IClassFixture<ApiSinBase>
{
    private const string FormatoNoAceptado = "Solo se aceptan imágenes JPG, PNG o WebP.";
    private const string Danada = "La imagen está dañada.";

    private static CancellationToken Cancelacion => TestContext.Current.CancellationToken;

    [Theory]
    [InlineData(SKEncodedImageFormat.Jpeg)]
    [InlineData(SKEncodedImageFormat.Png)]
    [InlineData(SKEncodedImageFormat.Webp)]
    public async Task Convierte_los_tres_formatos_a_WebP(SKEncodedImageFormat formato)
    {
        using var codec = await ConvertirAsync(ImagenDePrueba.Crear(formato: formato));

        Assert.Equal(SKEncodedImageFormat.Webp, codec.EncodedFormat);
        Assert.Equal((40, 20), (codec.Info.Width, codec.Info.Height));
    }

    [Theory]
    [InlineData("<svg xmlns=\"http://www.w3.org/2000/svg\"><script>alert(1)</script></svg>", FormatoNoAceptado)]
    [InlineData("<html><script>alert(1)</script></html>", FormatoNoAceptado)]
    [InlineData("GIF89a y lo que siga", FormatoNoAceptado)]
    [InlineData("BM y lo que siga", FormatoNoAceptado)]
    [InlineData("RIFF....WAVE y lo que siga", FormatoNoAceptado)]
    [InlineData("", FormatoNoAceptado)]
    [InlineData("\u00FF\u00D8\u00FF<script>alert(1)</script>", Danada)]
    [InlineData("\u0089PNG\r\n\u001A\n<script>alert(1)</script>", Danada)]
    [InlineData("RIFF....WEBP<script>alert(1)</script>", Danada)]
    public Task Rechaza_lo_que_no_es_una_imagen_aunque_empiece_como_una(string contenido, string mensaje) =>
        RechazaAsync(Encoding.Latin1.GetBytes(contenido), mensaje);

    [Theory]
    [InlineData(SKEncodedImageFormat.Jpeg)]
    [InlineData(SKEncodedImageFormat.Png)]
    [InlineData(SKEncodedImageFormat.Webp)]
    public Task Rechaza_una_imagen_cortada(SKEncodedImageFormat formato)
    {
        var completa = ImagenDePrueba.Crear(400, 300, formato);
        return RechazaAsync(completa[..(completa.Length / 2)], Danada);
    }

    [Fact]
    public async Task Rechaza_una_imagen_que_ocuparia_demasiada_memoria_sin_abrirla()
    {
        var bomba = CrearBomba(30_000, 30_000);

        Assert.True(bomba.Length < 1024);
        // Si intentara abrirla, diría que está dañada.
        await RechazaAsync(bomba, "La imagen acepta hasta 25 megapíxeles.");
    }

    [Fact]
    public async Task Reduce_una_imagen_grande_sin_deformarla()
    {
        using var codec = await ConvertirAsync(ImagenDePrueba.Crear(3200, 1200));

        Assert.Equal((1600, 600), (codec.Info.Width, codec.Info.Height));
    }

    [Fact]
    public async Task No_desaparece_una_imagen_muy_alargada()
    {
        using var codec = await ConvertirAsync(ImagenDePrueba.Crear(8000, 2));

        Assert.Equal((1600, 1), (codec.Info.Width, codec.Info.Height));
    }

    [Fact]
    public async Task Quita_los_metadatos_y_lo_que_venga_escondido()
    {
        const string Secreto = "GPS 14.6349,-90.5069 <script>alert(1)</script>";
        byte[] original = [.. ImagenDePrueba.CrearConMetadatos(1, Secreto), .. Encoding.ASCII.GetBytes(Secreto)];

        var convertida = Encoding.Latin1.GetString(await ObtenerConversor().ConvertirAsync(original, Cancelacion));

        Assert.DoesNotContain("GPS", convertida);
        Assert.DoesNotContain("script", convertida);
        Assert.DoesNotContain("Exif", convertida);
    }

    // Dónde queda la mitad roja, que en el archivo está a la izquierda, según la norma EXIF.
    [Theory]
    [InlineData(1, "izquierda")]
    [InlineData(2, "derecha")]
    [InlineData(3, "derecha")]
    [InlineData(4, "izquierda")]
    [InlineData(5, "arriba")]
    [InlineData(6, "arriba")]
    [InlineData(7, "abajo")]
    [InlineData(8, "abajo")]
    public async Task Endereza_las_fotos_de_celular(ushort giro, string lado)
    {
        var convertida = await ObtenerConversor().ConvertirAsync(ImagenDePrueba.CrearConMetadatos(giro, ""), Cancelacion);
        using var imagen = SKBitmap.Decode(convertida);
        var (ancho, alto) = (imagen.Width, imagen.Height);
        var (x, y) = lado switch
        {
            "izquierda" => (ancho / 4, alto / 2),
            "derecha" => (ancho * 3 / 4, alto / 2),
            "arriba" => (ancho / 2, alto / 4),
            _ => (ancho / 2, alto * 3 / 4),
        };

        Assert.Equal(giro < 5 ? (40, 20) : (20, 40), (ancho, alto));
        Assert.True(imagen.GetPixel(x, y).Red > 200);
        Assert.True(imagen.GetPixel(ancho - 1 - x, alto - 1 - y).Blue > 200);
    }

    private IConversorDeImagenes ObtenerConversor() => api.Services.GetRequiredService<IConversorDeImagenes>();

    private async Task<SKCodec> ConvertirAsync(byte[] original) =>
        SKCodec.Create(new MemoryStream(
            await ObtenerConversor().ConvertirAsync(original, Cancelacion)));

    private async Task RechazaAsync(byte[] archivo, string mensaje) =>
        Assert.Equal(mensaje, (await Assert.ThrowsAsync<ValidationException>(
            () => ObtenerConversor().ConvertirAsync(archivo, Cancelacion))).Message);

    /// <summary>Un PNG pequeño cuya cabecera declara otras dimensiones.</summary>
    private static byte[] CrearBomba(int ancho, int alto)
    {
        var png = ImagenDePrueba.Crear(formato: SKEncodedImageFormat.Png);
        BinaryPrimitives.WriteInt32BigEndian(png.AsSpan(16), ancho);
        BinaryPrimitives.WriteInt32BigEndian(png.AsSpan(20), alto);
        BinaryPrimitives.WriteUInt32BigEndian(png.AsSpan(29), Crc32(png.AsSpan(12, 17)));
        return png;
    }

    private static uint Crc32(ReadOnlySpan<byte> datos)
    {
        var crc = uint.MaxValue;
        foreach (var dato in datos)
        {
            crc ^= dato;
            for (var bit = 0; bit < 8; bit++)
            {
                crc = (crc >> 1) ^ ((crc & 1) * 0xEDB88320);
            }
        }

        return ~crc;
    }
}
