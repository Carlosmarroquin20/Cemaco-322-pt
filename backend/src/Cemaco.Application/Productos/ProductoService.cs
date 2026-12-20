using Cemaco.Domain;

namespace Cemaco.Application.Productos;

public sealed class ProductoService(IProductoRepository productos)
{
    private const int SimilaresMaximos = 5;

    public async Task<Pagina<ProductoDelPanel>> ListarProductosAsync(
        int numero, string busqueda, CancellationToken cancelacion)
    {
        var pagina = await productos.ListarAsync(numero, busqueda.Trim(), cancelacion);
        return new([.. pagina.Elementos.Select(ProductoDelPanel.De)], pagina.Numero, pagina.Total);
    }

    public async Task<Pagina<ProductoDeTienda>> ListarProductosDeTiendaAsync(
        int numero, Categoria? categoria, CancellationToken cancelacion)
    {
        var pagina = await productos.ListarVisiblesEnTiendaAsync(numero, categoria, cancelacion);
        return new([.. pagina.Elementos.Select(ProductoDeTienda.De)], pagina.Numero, pagina.Total);
    }

    /// <returns>Nada si no existe o no está publicado: la tienda no distingue un caso del otro.</returns>
    public async Task<DetalleDeTienda?> BuscarProductoDeTiendaAsync(Guid id, CancellationToken cancelacion)
    {
        var producto = await productos.BuscarAsync(id, cancelacion);
        if (producto is null || !producto.EsVisibleEnTienda())
        {
            return null;
        }

        return DetalleDeTienda.De(
            producto, await productos.ListarSimilaresAsync(producto, SimilaresMaximos, cancelacion));
    }

    public async Task<ProductoDelPanel?> BuscarProductoAsync(Guid id, CancellationToken cancelacion) =>
        await productos.BuscarAsync(id, cancelacion) is { } producto ? ProductoDelPanel.De(producto) : null;

    public async Task<ProductoDelPanel> CrearProductoAsync(DatosDeProducto datos, CancellationToken cancelacion)
    {
        var producto = new Producto(datos);
        productos.Agregar(producto);
        await productos.GuardarAsync(cancelacion);
        return ProductoDelPanel.De(producto);
    }

    public async Task<ProductoDelPanel?> ActualizarProductoAsync(
        Guid id, uint version, DatosDeProducto datos, CancellationToken cancelacion)
    {
        var producto = await productos.BuscarAsync(id, cancelacion);
        if (producto is null)
        {
            return null;
        }

        producto.ExigirVersion(version);
        producto.Actualizar(datos);
        await productos.GuardarAsync(cancelacion);
        return ProductoDelPanel.De(producto);
    }

    public async Task<bool> EliminarProductoAsync(Guid id, CancellationToken cancelacion)
    {
        var producto = await productos.BuscarAsync(id, cancelacion);
        if (producto is null)
        {
            return false;
        }

        producto.Eliminar();
        await productos.GuardarAsync(cancelacion);
        return true;
    }
}
