using Cemaco.Domain;

namespace Cemaco.Application.Productos;

public interface IProductoRepository
{
    Task<Pagina<Producto>> ListarAsync(int numero, CancellationToken cancelacion);

    Task<Pagina<Producto>> ListarVisiblesEnTiendaAsync(
        int numero, Categoria? categoria, CancellationToken cancelacion);

    /// <summary>Los otros productos visibles de su categoría, primero los de precio más cercano.</summary>
    Task<IReadOnlyList<Producto>> ListarSimilaresAsync(Producto producto, int cantidad, CancellationToken cancelacion);

    Task<Producto?> BuscarAsync(Guid id, CancellationToken cancelacion);

    void Agregar(Producto producto);

    /// <exception cref="ConflictoException">El SKU ya existe u otra persona modificó el producto.</exception>
    Task GuardarAsync(CancellationToken cancelacion);
}
