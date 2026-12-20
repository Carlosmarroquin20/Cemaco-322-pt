using System.ComponentModel.DataAnnotations;

namespace Cemaco.Domain;

/// <summary>Lo que una persona escribe de una categoría y los límites que debe cumplir.</summary>
public sealed record DatosDeCategoria
{
    public const int NombreMaximo = 50;

    [Required(ErrorMessage = "Escribe el nombre.")]
    [MaxLength(NombreMaximo, ErrorMessage = "El nombre acepta hasta {1} caracteres.")]
    [RegularExpression(@"\P{Cc}+", ErrorMessage = "El nombre tiene caracteres no válidos.")]
    public required string Nombre { get; init; }
}
