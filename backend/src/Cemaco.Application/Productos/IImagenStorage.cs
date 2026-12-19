namespace Cemaco.Application.Productos;

public interface IImagenStorage
{
    Task GuardarAsync(Guid id, ImagenConvertida imagen, CancellationToken cancelacion);

    /// <summary>Devuelve null si no existe.</summary>
    Task<Stream?> AbrirAsync(Guid id, bool miniatura, CancellationToken cancelacion);

    Task BorrarAsync(Guid id);
}
