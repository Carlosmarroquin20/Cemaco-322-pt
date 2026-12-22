using System.Globalization;
using Cemaco.Application.Busqueda;
using Cemaco.Application.Categorias;
using Cemaco.Domain;

namespace Cemaco.Application.Productos;

public sealed class ProductoService(IProductoRepository productos, ICategoriaRepository categorias)
{
    private const int SimilaresMaximos = 5;
    private const string Descripcion = "Descripción";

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

    /// <summary>Busca en todo el catálogo publicado aplicando rango de precio y orden antes de recortar.</summary>
    public async Task<IReadOnlyList<ProductoDeTienda>> BuscarParaAsistenteAsync(
        string busqueda,
        decimal? precioMinimo,
        decimal? precioMaximo,
        string? ordenarPor,
        int maximo,
        CancellationToken cancelacion)
    {
        var visibles = await productos.ListarTodosLosVisiblesAsync(categoriaId: null, cancelacion);
        IEnumerable<Producto> encontrados = visibles;
        if (!string.IsNullOrWhiteSpace(busqueda))
        {
            var nombres = (await categorias.ListarAsync(cancelacion))
                .ToDictionary(categoria => categoria.Id, categoria => categoria.Nombre);
            encontrados = Buscador.Buscar(busqueda, visibles, nombres);
        }

        if (precioMinimo is { } minimo)
        {
            encontrados = encontrados.Where(producto => producto.Precio >= minimo);
        }

        if (precioMaximo is { } limite)
        {
            encontrados = encontrados.Where(producto => producto.Precio <= limite);
        }

        encontrados = ordenarPor switch
        {
            "precio_asc" => encontrados.OrderBy(producto => producto.Precio).ThenBy(producto => producto.Id),
            "precio_desc" => encontrados.OrderByDescending(producto => producto.Precio).ThenBy(producto => producto.Id),
            _ => encontrados,
        };

        return [.. encontrados.Take(maximo).Select(ProductoDeTienda.De)];
    }

    /// <returns>Nada si no existe o no está publicado: la tienda no distingue un caso del otro.</returns>
    public async Task<DetalleDeTienda?> BuscarProductoDeTiendaAsync(Guid id, CancellationToken cancelacion)
    {
        var producto = await productos.BuscarVisibleAsync(id, cancelacion);
        if (producto is null)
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

    public async Task<ProductoDelPanel> CrearProductoAsync(
        DatosDeProducto datos, string responsable, CancellationToken cancelacion)
    {
        var producto = new Producto(await AsignarSkuAsync(datos, cancelacion));
        productos.Agregar(producto);
        await productos.GuardarAsync(
            CambioDelPanel.De(producto, AccionDelPanel.Crear, responsable), cancelacion);
        return ProductoDelPanel.De(producto);
    }

    public async Task<ProductoDelPanel?> ActualizarProductoAsync(
        Guid id, uint version, DatosDeProducto datos, string responsable, CancellationToken cancelacion)
    {
        var producto = await productos.BuscarAsync(id, cancelacion);
        if (producto is null)
        {
            return null;
        }

        producto.ExigirVersion(version);
        var antes = await DescribirAsync(producto, cancelacion);
        producto.Actualizar(await AsignarSkuAsync(datos, cancelacion));
        var detalles = Comparar(antes, await DescribirAsync(producto, cancelacion));
        await productos.GuardarAsync(
            detalles.Count == 0 ? null : CambioDelPanel.De(producto, AccionDelPanel.Editar, responsable, detalles),
            cancelacion);
        return ProductoDelPanel.De(producto);
    }

    public async Task<bool> EliminarProductoAsync(Guid id, string responsable, CancellationToken cancelacion)
    {
        var producto = await productos.BuscarAsync(id, cancelacion);
        if (producto is null)
        {
            return false;
        }

        producto.Eliminar();
        await productos.GuardarAsync(
            CambioDelPanel.De(producto, AccionDelPanel.Eliminar, responsable), cancelacion);
        return true;
    }

    private async Task<(string Campo, string Valor)[]> DescribirAsync(Producto producto, CancellationToken cancelacion) =>
    [
        ("Nombre", producto.Nombre),
        ("SKU", producto.Sku),
        ("Precio", string.Create(CultureInfo.InvariantCulture, $"Q{producto.Precio:N2}")),
        ("Inventario", producto.Inventario.ToString(CultureInfo.InvariantCulture)),
        // Si la categoría elegida ya no existe, la base lo rechaza al guardar.
        ("Categoría", (await categorias.BuscarAsync(producto.CategoriaId, cancelacion))?.Nombre ?? ""),
        (Descripcion, producto.Descripcion),
    ];

    private static IReadOnlyList<string> Comparar(
        (string Campo, string Valor)[] antes, (string Campo, string Valor)[] despues) =>
    [
        .. antes.Zip(despues)
            .Where(par => par.First.Valor != par.Second.Valor)
            // La descripción es muy larga para mostrar las dos.
            .Select(par => par.First.Campo == Descripcion
                ? Descripcion
                : $"{par.First.Campo}: {par.First.Valor} → {par.Second.Valor}"),
    ];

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
