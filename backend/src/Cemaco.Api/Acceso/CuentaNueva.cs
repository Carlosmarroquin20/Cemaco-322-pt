using System.ComponentModel.DataAnnotations;
using Cemaco.Infrastructure.Usuarios;

namespace Cemaco.Api.Acceso;

/// <summary>Las mismas reglas para un cliente que se registra y para un colaborador que crea el Administrador.</summary>
public sealed record CuentaNueva(
    [Required(ErrorMessage = "Escribe el correo.")]
    [MaxLength(256, ErrorMessage = "El correo es demasiado largo.")]
    // Las partes no se repiten ni se solapan, así que un texto largo no puede volverla lenta.
    [RegularExpression(@"[^@\s\p{Cc}]+@[^@\s\p{Cc}]+", ErrorMessage = "Escribe un correo como nombre@ejemplo.com.")]
    string Correo,
    [Required(ErrorMessage = "Escribe la contraseña.")]
    [StringLength(
        Usuario.ContrasenaMaxima,
        MinimumLength = Usuario.ContrasenaMinima,
        ErrorMessage = "La contraseña debe tener entre {2} y {1} caracteres.")]
    string Contrasena);
