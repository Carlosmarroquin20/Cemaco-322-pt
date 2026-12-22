using Cemaco.Domain;

namespace Cemaco.Application.Pedidos;

/// <summary>Lo que muestran las listas del panel y del cliente.</summary>
public sealed record PedidoEnLista(
    Guid Id, long Numero, DateTimeOffset CreadoEn, string Recibe, string? Tienda, decimal Total, EstadoDePedido Estado);
