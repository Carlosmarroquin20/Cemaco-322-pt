using Cemaco.Domain;

namespace Cemaco.Application.Productos;

/// <summary>La página de un producto. Igual que en el listado: sin inventario, SKU ni versión.</summary>
public sealed record DetalleDeTienda(
    Guid Id,
    string Nombre,
    string Descripcion,
    decimal Precio,
    Categoria Categoria,
    IReadOnlyList<Guid> Imagenes,
    IReadOnlyList<ProductoDeTienda> Similares)
{
    public static DetalleDeTienda De(Producto producto, IEnumerable<Producto> similares) => new(
        producto.Id,
        producto.Nombre,
        producto.Descripcion,
        producto.Precio,
        producto.Categoria,
        producto.Imagenes,
        [.. similares.Select(ProductoDeTienda.De)]);
}
