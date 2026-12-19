using Cemaco.Application.Productos;
using Microsoft.Extensions.Options;

namespace Cemaco.Infrastructure.Productos;

/// <summary>Guarda las imágenes en una carpeta. Para usar otro servicio basta con cambiar esta clase.</summary>
internal sealed class ImagenStorage(IOptions<ImagenesOptions> options) : IImagenStorage
{
    public Task GuardarAsync(Guid id, byte[] contenido, CancellationToken cancelacion) =>
        File.WriteAllBytesAsync(Ruta(id), contenido, cancelacion);

    public Task<Stream?> AbrirAsync(Guid id, CancellationToken cancelacion) =>
        Task.FromResult<Stream?>(File.Exists(Ruta(id)) ? File.OpenRead(Ruta(id)) : null);

    public Task BorrarAsync(Guid id)
    {
        File.Delete(Ruta(id));
        return Task.CompletedTask;
    }

    // El nombre sale de un Guid, nunca de un texto del usuario: no puede apuntar a otra carpeta.
    private string Ruta(Guid id) => Path.Combine(options.Value.Carpeta, $"{id:N}.webp");
}
