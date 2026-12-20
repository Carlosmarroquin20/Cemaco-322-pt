using Cemaco.Application.Busqueda;
using Cemaco.Application.Categorias;
using Cemaco.Domain;

namespace Cemaco.Application.Productos;

public sealed class ProductoService(IProductoRepository productos, ICategoriaRepository categorias)
{
    private const int SimilaresMaximos = 5;

    public async Task<Pagina<ProductoDelPanel>> ListarProductosAsync(
        int numero, string busqueda, string filtro, CancellationToken cancelacion)
    {
        var pagina = await productos.ListarAsync(numero, busqueda.Trim(), filtro, cancelacion);
        return new([.. pagina.Elementos.Select(ProductoDelPanel.De)], pagina.Numero, pagina.Total);
    }

    public Task<ResumenDeProductos> ResumirProductosAsync(CancellationToken cancelacion) =>
        productos.ResumirAsync(cancelacion);

    public async Task<Pagina<ProductoDeTienda>> ListarProductosDeTiendaAsync(
        int numero, string busqueda, Guid? categoriaId, CancellationToken cancelacion)
    {
        var pagina = string.IsNullOrWhiteSpace(busqueda)
            ? await productos.ListarVisiblesEnTiendaAsync(numero, categoriaId, cancelacion)
            : await BuscarEnTiendaAsync(numero, busqueda, categoriaId, cancelacion);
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

        var categoria = await categorias.BuscarAsync(producto.CategoriaId, cancelacion);
        return DetalleDeTienda.De(
            producto,
            // La base no permite eliminar una categoría que tenga productos.
            categoria!,
            await productos.ListarSimilaresAsync(producto, SimilaresMaximos, cancelacion));
    }

    public async Task<ProductoDelPanel?> BuscarProductoAsync(Guid id, CancellationToken cancelacion) =>
        await productos.BuscarAsync(id, cancelacion) is { } producto ? ProductoDelPanel.De(producto) : null;

    public async Task<ProductoDelPanel> CrearProductoAsync(DatosDeProducto datos, CancellationToken cancelacion)
    {
        var producto = new Producto(await AsignarSkuAsync(datos, cancelacion));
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
        producto.Actualizar(await AsignarSkuAsync(datos, cancelacion));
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

    private async Task<Pagina<Producto>> BuscarEnTiendaAsync(
        int numero, string busqueda, Guid? categoriaId, CancellationToken cancelacion)
    {
        var visibles = await productos.ListarTodosLosVisiblesAsync(categoriaId, cancelacion);
        var nombres = (await categorias.ListarAsync(cancelacion))
            .ToDictionary(categoria => categoria.Id, categoria => categoria.Nombre);

        var encontrados = Buscador.Buscar(busqueda, visibles, nombres);
        return new(
            [.. encontrados.Skip((numero - 1) * Pagina<Producto>.Tamano).Take(Pagina<Producto>.Tamano)],
            numero,
            encontrados.Count);
    }

    private async Task<DatosDeProducto> AsignarSkuAsync(DatosDeProducto datos, CancellationToken cancelacion)
    {
        if (datos.Sku is not null)
        {
            return datos;
        }

        string sku;
        do
        {
            sku = $"CEM-{await productos.TomarNumeroDeSkuAsync(cancelacion):D6}";
        }
        // Alguien pudo escribir ese mismo SKU a mano.
        while (await productos.ExisteSkuAsync(sku, cancelacion));

        return datos with { Sku = sku };
    }
}
