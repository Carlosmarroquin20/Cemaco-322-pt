using Cemaco.Domain;

namespace Cemaco.Application.Productos;

/// <summary>Lo que ve el personal, incluido el inventario exacto. La tienda nunca recibe este tipo.</summary>
public sealed record ProductoDelPanel(
    Guid Id,
    string Nombre,
    string Descripcion,
    decimal Precio,
    string Sku,
    int Inventario,
    bool InventarioBajo,
    Categoria Categoria,
    IReadOnlyList<Guid> Imagenes,
    bool VisibleEnTienda,
    uint Version)
{
    public static ProductoDelPanel De(Producto producto) => new(
        producto.Id,
        producto.Nombre,
        producto.Descripcion,
        producto.Precio,
        producto.Sku,
        producto.Inventario,
        producto.TieneInventarioBajo(),
        producto.Categoria,
        producto.Imagenes,
        producto.EsVisibleEnTienda(),
        producto.Version);
}
