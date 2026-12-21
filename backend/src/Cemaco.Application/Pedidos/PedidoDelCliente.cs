using Cemaco.Domain;

namespace Cemaco.Application.Pedidos;

public sealed record PedidoDelCliente(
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
    string UltimosCuatro)
{
    public static PedidoDelCliente De(Pedido pedido) => new(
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
        pedido.UltimosCuatro);
}

public sealed record OpcionesDeEntrega(decimal CostoADomicilio, IReadOnlyList<Tienda> Tiendas);
