using System.ComponentModel.DataAnnotations;
using Cemaco.Infrastructure.Usuarios;

namespace Cemaco.Api.Acceso;

// Público porque AddValidation ignora, sin avisar, los tipos que no lo son.
public sealed record Credenciales(
    [Required(ErrorMessage = "Escribe el correo.")]
    [MaxLength(256, ErrorMessage = "El correo es demasiado largo.")]
    // Sin caracteres de control: PostgreSQL falla si recibe el carácter nulo.
    [RegularExpression(@"\P{Cc}+", ErrorMessage = "El correo no es válido.")]
    string Correo,
    [Required(ErrorMessage = "Escribe la contraseña.")]
    [MaxLength(Usuario.ContrasenaMaxima, ErrorMessage = "La contraseña es demasiado larga.")]
    string Contrasena);
