using System.ComponentModel.DataAnnotations;

namespace Cemaco.Domain;

/// <param name="Recibe">Nombre de quien recibe el pedido.</param>
/// <param name="Telefono">Ocho dígitos.</param>
/// <param name="Direccion">Solo si es a domicilio.</param>
/// <param name="Tienda">Solo si se recoge en una: su nombre.</param>
public sealed record DatosDeEntrega(
    [Required(ErrorMessage = "Escribe quién recibe el pedido.")]
    [MaxLength(DatosDeEntrega.RecibeMaximo, ErrorMessage = "El nombre acepta hasta {1} caracteres.")]
    // Sin caracteres de control: PostgreSQL falla si recibe el carácter nulo.
    [RegularExpression(@"\P{Cc}+", ErrorMessage = "El nombre no es válido.")]
    string Recibe,
    [Required(ErrorMessage = "Escribe un teléfono.")]
    [RegularExpression("[0-9]{8}", ErrorMessage = "El teléfono debe tener 8 dígitos.")]
    string Telefono,
    [MaxLength(DatosDeEntrega.DireccionMaxima, ErrorMessage = "La dirección acepta hasta {1} caracteres.")]
    [RegularExpression(@"\P{Cc}+", ErrorMessage = "La dirección no es válida.")]
    string? Direccion,
    string? Tienda) : IValidatableObject
{
    public const int RecibeMaximo = 100;
    public const int DireccionMaxima = 200;

    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
        if (string.IsNullOrWhiteSpace(Direccion) == string.IsNullOrEmpty(Tienda))
        {
            yield return new("Escribe la dirección de entrega o elige una tienda.", [nameof(Direccion)]);
        }

        if (!string.IsNullOrEmpty(Tienda) && Domain.Tienda.Todas.All(tienda => tienda.Nombre != Tienda))
        {
            yield return new("Elige una tienda de la lista.", [nameof(Tienda)]);
        }
    }
}
