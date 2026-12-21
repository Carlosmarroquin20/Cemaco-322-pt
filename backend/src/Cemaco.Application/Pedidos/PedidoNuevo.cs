using System.ComponentModel.DataAnnotations;
using Cemaco.Application.Carrito;
using Cemaco.Application.Tarjetas;
using Cemaco.Domain;

namespace Cemaco.Application.Pedidos;

/// <param name="Intento">Uno por compra. Repetirlo devuelve el mismo pedido en lugar de cobrar otra vez.</param>
/// <param name="Lineas"></param>
/// <param name="Entrega"></param>
/// <param name="Tarjeta"></param>
/// <param name="Total">El que el cliente vio. No se cobra si ya no es el correcto.</param>
public sealed record PedidoNuevo(
    Guid Intento,
    [Required(ErrorMessage = "Falta la lista de productos.")]
    [MinLength(1, ErrorMessage = "El carrito está vacío.")]
    [MaxLength(CarritoService.LineasMaximas, ErrorMessage = "El carrito acepta hasta {1} productos.")]
    IReadOnlyList<LineaDeCarrito> Lineas,
    [Required(ErrorMessage = "Faltan los datos de entrega.")]
    DatosDeEntrega Entrega,
    [Required(ErrorMessage = "Faltan los datos de la tarjeta.")]
    DatosDeTarjeta Tarjeta,
    decimal Total);
