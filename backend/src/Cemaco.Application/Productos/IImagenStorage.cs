namespace Cemaco.Application.Productos;

public interface IImagenStorage
{
    Task GuardarAsync(Guid id, byte[] contenido, CancellationToken cancelacion);

    /// <summary>Devuelve null si no existe.</summary>
    Task<Stream?> AbrirAsync(Guid id, CancellationToken cancelacion);

    Task BorrarAsync(Guid id);
}
