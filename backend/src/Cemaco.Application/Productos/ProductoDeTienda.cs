using Cemaco.Domain;

namespace Cemaco.Application.Productos;

/// <summary>Lo único que sale sin sesión. Sin inventario, SKU ni versión.</summary>
public sealed record ProductoDeTienda(Guid Id, string Nombre, decimal Precio, Guid Imagen)
{
    // Siempre hay una primera imagen: sin ella, el producto no es visible.
    public static ProductoDeTienda De(Producto producto) =>
        new(producto.Id, producto.Nombre, producto.Precio, producto.Imagenes[0]);
}
