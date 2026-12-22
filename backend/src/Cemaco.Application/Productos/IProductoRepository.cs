using Cemaco.Domain;

namespace Cemaco.Application.Productos;

public interface IProductoRepository
{
    /// <summary>
    /// Busca parte del nombre o del SKU, sin distinguir mayúsculas ni tildes. Vacía, trae todos. El filtro es uno
    /// de los valores de <see cref="FiltroDelPanel"/>.
    /// </summary>
    Task<Pagina<Producto>> ListarAsync(int numero, string busqueda, string filtro, CancellationToken cancelacion);

    Task<ResumenDeProductos> ResumirAsync(CancellationToken cancelacion);

    Task<Pagina<Producto>> ListarVisiblesEnTiendaAsync(
        int numero, Guid? categoriaId, CancellationToken cancelacion);

    /// <summary>Sin páginas, para que el buscador pueda compararlos todos.</summary>
    Task<IReadOnlyList<Producto>> ListarTodosLosVisiblesAsync(Guid? categoriaId, CancellationToken cancelacion);

    /// <summary>Los otros productos visibles de su categoría, primero los de precio más cercano.</summary>
    Task<IReadOnlyList<Producto>> ListarSimilaresAsync(Producto producto, int cantidad, CancellationToken cancelacion);

    /// <summary>Los que existen y se ven en la tienda; los demás no vienen.</summary>
    Task<IReadOnlyList<Producto>> ListarVisiblesAsync(IReadOnlyCollection<Guid> ids, CancellationToken cancelacion);

    /// <summary>Nadie más puede venderlos ni editarlos hasta que termine la transacción.</summary>
    Task<IReadOnlyList<Producto>> BloquearAsync(Guid[] ids, CancellationToken cancelacion);

    Task<Producto?> BuscarAsync(Guid id, CancellationToken cancelacion);

    /// <summary>Solo si existe y se ve en la tienda: los ocultos no salen de la base.</summary>
    Task<Producto?> BuscarVisibleAsync(Guid id, CancellationToken cancelacion);

    Task<bool> ExisteSkuAsync(string sku, CancellationToken cancelacion);

    /// <summary>Nunca entrega el mismo número dos veces, aunque se pida a la vez.</summary>
    Task<long> TomarNumeroDeSkuAsync(CancellationToken cancelacion);

    void Agregar(Producto producto);

    /// <summary>Guarda el producto y su registro en el historial: los dos o ninguno.</summary>
    /// <param name="cambio">Nulo si al final nada cambió.</param>
    /// <param name="cancelacion">Detiene el guardado si quien lo pidió ya no espera.</param>
    /// <exception cref="ConflictoException">El SKU ya existe, la categoría no, u otra persona modificó el producto.</exception>
    Task GuardarAsync(CambioDelPanel? cambio, CancellationToken cancelacion);
}
