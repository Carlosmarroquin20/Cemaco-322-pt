using System.ComponentModel.DataAnnotations;

namespace Cemaco.Application.Carrito;

public sealed record RevisionDeCarrito(
    [Required(ErrorMessage = "Falta la lista de productos.")]
    [MaxLength(CarritoService.LineasMaximas, ErrorMessage = "El carrito acepta hasta {1} productos.")]
    IReadOnlyList<LineaDeCarrito> Lineas);

public sealed record LineaDeCarrito(
    Guid ProductoId,
    [Range(1, CarritoService.CantidadMaxima, ErrorMessage = "La cantidad debe estar entre {1} y {2}.")]
    int Cantidad);
