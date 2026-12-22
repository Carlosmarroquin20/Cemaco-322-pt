using Cemaco.Domain;

namespace Cemaco.Application.Pedidos;

/// <summary>Siguiente es el único estado al que puede avanzar. Es nulo si ya terminó.</summary>
public sealed record PedidoDelPanel(
    Guid Id,
    long Numero,
    DateTimeOffset CreadoEn,
    string Recibe,
    string Telefono,
    string? Direccion,
    string? Tienda,
    IReadOnlyList<LineaDePedido> Lineas,
    decimal CostoDeEnvio,
    decimal Total,
    EstadoDePedido Estado,
    EstadoDePedido? Siguiente,
    bool SePuedeCancelar,
    IReadOnlyList<CambioDeEstado> Cambios)
{
    public static PedidoDelPanel De(Pedido pedido) => new(
        pedido.Id,
        pedido.Numero,
        pedido.CreadoEn,
        pedido.Recibe,
        pedido.Telefono,
        pedido.Direccion,
        pedido.Tienda,
        pedido.Lineas,
        pedido.CostoDeEnvio,
        pedido.Total,
        pedido.Estado,
        pedido.Pendientes.Cast<EstadoDePedido?>().FirstOrDefault(),
        pedido.SePuedeCancelar,
        [.. pedido.Cambios.OrderBy(cambio => cambio.Fecha)]);
}
