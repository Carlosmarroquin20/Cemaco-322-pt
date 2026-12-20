using System.ComponentModel.DataAnnotations;

namespace Cemaco.Domain;

/// <summary>
/// Lo que una persona escribe de un producto y los límites que debe cumplir. Es la única definición:
/// la usan el producto al guardarse y la API para decir qué campo está mal.
/// </summary>
public sealed record DatosDeProducto : IValidatableObject
{
    public const int NombreMaximo = 150;
    public const int DescripcionMaxima = 2000;
    public const int SkuMaximo = 30;

    // PostgreSQL falla si recibe el carácter nulo; los demás de control no tienen sentido en un nombre.
    [Required(ErrorMessage = "Escribe el nombre.")]
    [MaxLength(NombreMaximo, ErrorMessage = "El nombre acepta hasta {1} caracteres.")]
    [RegularExpression(@"\P{Cc}+", ErrorMessage = "El nombre tiene caracteres no válidos.")]
    public required string Nombre { get; init; }

    [Required(ErrorMessage = "Escribe la descripción.")]
    [MaxLength(DescripcionMaxima, ErrorMessage = "La descripción acepta hasta {1} caracteres.")]
    [RegularExpression(@"[^\0]+", ErrorMessage = "La descripción tiene caracteres no válidos.")]
    public required string Descripcion { get; init; }

    [Range(typeof(decimal), "0.01", "999999.99", ParseLimitsInInvariantCulture = true,
        ErrorMessage = "El precio debe estar entre Q0.01 y Q999,999.99.")]
    public required decimal Precio { get; init; }

    /// <summary>Nulo pide que el sistema lo genere. Hay que decirlo: omitirlo es un error.</summary>
    [MinLength(1, ErrorMessage = "Escribe el SKU.")]
    [MaxLength(SkuMaximo, ErrorMessage = "El SKU acepta hasta {1} caracteres.")]
    [RegularExpression("[A-Za-z0-9-]+", ErrorMessage = "El SKU solo acepta letras, números y guiones.")]
    public required string? Sku { get; init; }

    [Range(0, 1_000_000, ErrorMessage = "El inventario debe estar entre 0 y 1,000,000.")]
    public required int Inventario { get; init; }

    [EnumDataType(typeof(Categoria), ErrorMessage = "La categoría no es válida.")]
    public required Categoria Categoria { get; init; }

    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
        // La base redondearía en silencio, y el precio guardado no sería el que se escribió.
        if (decimal.Round(Precio, 2) != Precio)
        {
            yield return new ValidationResult("El precio acepta hasta dos decimales.", [nameof(Precio)]);
        }
    }
}
