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
    string UltimosCuatro,
    EstadoDePedido Estado,
    IReadOnlyList<PasoDelPedido> Pasos)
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
        pedido.UltimosCuatro,
        pedido.Estado,
        [
            .. pedido.Cambios.OrderBy(cambio => cambio.Fecha).Select(cambio => new PasoDelPedido(cambio.Estado, cambio.Fecha)),
            .. pedido.Pendientes.Select(estado => new PasoDelPedido(estado, Fecha: null)),
        ]);
}

/// <summary>
/// Una estación del avance; su fecha es nula si todavía no llega ahí. No dice quién la registró: ese dato es del
/// personal.
/// </summary>
public sealed record PasoDelPedido(EstadoDePedido Estado, DateTimeOffset? Fecha);

public sealed record OpcionesDeEntrega(decimal CostoADomicilio, IReadOnlyList<Tienda> Tiendas);
