using Cemaco.Domain;

namespace Cemaco.Application.Productos;

public sealed class ProductoService(IProductoRepository productos)
{
    public async Task<Pagina<ProductoDelPanel>> ListarProductosAsync(int numero, CancellationToken cancelacion)
    {
        var pagina = await productos.ListarAsync(numero, cancelacion);
        return new([.. pagina.Elementos.Select(ProductoDelPanel.De)], pagina.Numero, pagina.Total);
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

        // Es la versión que la persona tenía en pantalla al empezar a editar.
        if (producto.Version != version)
        {
            throw ConflictoException.EdicionSimultanea();
        }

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
