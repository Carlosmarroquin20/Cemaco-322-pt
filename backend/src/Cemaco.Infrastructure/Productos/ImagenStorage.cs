using Cemaco.Application.Productos;
using Microsoft.Extensions.Options;

namespace Cemaco.Infrastructure.Productos;

/// <summary>Guarda las imágenes en una carpeta. Para usar otro servicio basta con cambiar esta clase.</summary>
internal sealed class ImagenStorage(IOptions<ImagenesOptions> options) : IImagenStorage
{
    public async Task GuardarAsync(Guid id, ImagenConvertida imagen, CancellationToken cancelacion)
    {
        await File.WriteAllBytesAsync(Ruta(id, miniatura: false), imagen.Completa, cancelacion);
        await File.WriteAllBytesAsync(Ruta(id, miniatura: true), imagen.Miniatura, cancelacion);
    }

    public Task<Stream?> AbrirAsync(Guid id, bool miniatura, CancellationToken cancelacion)
    {
        var ruta = Ruta(id, miniatura);
        return Task.FromResult<Stream?>(File.Exists(ruta) ? File.OpenRead(ruta) : null);
    }

    public Task BorrarAsync(Guid id)
    {
        File.Delete(Ruta(id, miniatura: false));
        File.Delete(Ruta(id, miniatura: true));
        return Task.CompletedTask;
    }

    // El nombre sale de un Guid, nunca de un texto del usuario: no puede apuntar a otra carpeta.
    private string Ruta(Guid id, bool miniatura) =>
        Path.Combine(options.Value.Carpeta, $"{id:N}{(miniatura ? "-miniatura" : "")}.webp");
}
