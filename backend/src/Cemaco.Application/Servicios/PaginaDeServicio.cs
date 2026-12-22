using Cemaco.Domain;

namespace Cemaco.Application.Servicios;

/// <summary>
/// Lo que la tienda informa al cliente. Lo leen su página y el asistente, para que los dos digan lo mismo.
/// </summary>
public sealed record PaginaDeServicio(string Id, string Titulo, string Resumen, IReadOnlyList<SeccionDeServicio> Secciones)
{
    public static IReadOnlyList<PaginaDeServicio> Todas { get; } =
    [
        new("envios", "Envíos y retiro en tienda", "Cómo recibes lo que compras y cuánto cuesta.",
        [
            new("A domicilio", $"Cuesta Q{Pedido.CostoADomicilio:0.##} por pedido, sin importar cuántos productos lleve."),
            new("Recoger en tienda", $"Es gratis en cualquiera de nuestras {Tienda.Todas.Count} tiendas. Al pagar eliges en cuál."),
            new("Cómo saber en qué va", "Entra a Mi cuenta y luego a Mis pedidos. Ahí ves cada paso, desde que lo recibimos hasta que se entrega. No damos una fecha exacta de entrega."),
        ]),
        new("garantia", "Garantía", "Qué hacer si un producto sale con un defecto.",
        [
            new("Cuánto dura", "Seis meses desde el día en que recibes el producto."),
            new("Qué cubre", "Los defectos de fábrica: piezas que llegan dañadas o que fallan con el uso normal."),
            new("Qué no cubre", "Los golpes, el desgaste normal y los daños por un uso distinto al que indica el producto."),
            new("Cómo pedirla", "Lleva el producto y tu número de pedido a cualquiera de nuestras tiendas, o abre un reclamo desde el pedido. Está en Mi cuenta, en Mis pedidos."),
        ]),
        new("devoluciones", "Devoluciones", "Qué hacer si cambias de opinión.",
        [
            new("Plazo", "Quince días desde el día en que recibes el producto."),
            new("Condiciones", "El producto debe estar sin usar, en su empaque y con todos sus accesorios."),
            new("Cómo devolverlo", "Lleva el producto y tu número de pedido a cualquiera de nuestras tiendas, o abre un reclamo desde el pedido. Está en Mi cuenta, en Mis pedidos."),
            new("Tu dinero", "Regresa a la tarjeta con la que pagaste. El costo del envío a domicilio no se devuelve."),
        ]),
        new("tiendas", "Tiendas", "Dónde puedes recoger tu pedido.",
            [.. Tienda.Todas.Select(tienda => new SeccionDeServicio(tienda.Nombre, tienda.Direccion))]),
    ];
}

public sealed record SeccionDeServicio(string Titulo, string Texto);
