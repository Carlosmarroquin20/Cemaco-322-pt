using Cemaco.Domain;

namespace Cemaco.Application.Carrito;

// Los no disponibles se despublicaron, se eliminaron o nunca existieron. Van sin nombre: de lo que no está
// publicado no se revela nada.
public sealed record CarritoRevisado(
    IReadOnlyList<LineaRevisada> Lineas, IReadOnlyList<Guid> NoDisponibles, decimal Total);

public sealed record LineaRevisada(
    Guid ProductoId, string Nombre, decimal Precio, Guid Imagen, int Cantidad, decimal Subtotal)
{
    public static LineaRevisada De(Producto producto, int cantidad) =>
        new(producto.Id, producto.Nombre, producto.Precio, producto.Imagenes[0], cantidad, producto.Precio * cantidad);
}
