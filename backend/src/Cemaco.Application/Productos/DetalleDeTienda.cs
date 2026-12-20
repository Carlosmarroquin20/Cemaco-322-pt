using Cemaco.Application.Categorias;
using Cemaco.Domain;

namespace Cemaco.Application.Productos;

/// <summary>La página de un producto. Igual que en el listado: sin inventario, SKU ni versión.</summary>
public sealed record DetalleDeTienda(
    Guid Id,
    string Nombre,
    string Descripcion,
    decimal Precio,
    OpcionDeCategoria Categoria,
    IReadOnlyList<Guid> Imagenes,
    IReadOnlyList<ProductoDeTienda> Similares)
{
    public static DetalleDeTienda De(Producto producto, Categoria categoria, IEnumerable<Producto> similares) => new(
        producto.Id,
        producto.Nombre,
        producto.Descripcion,
        producto.Precio,
        OpcionDeCategoria.De(categoria),
        producto.Imagenes,
        [.. similares.Select(ProductoDeTienda.De)]);
}
