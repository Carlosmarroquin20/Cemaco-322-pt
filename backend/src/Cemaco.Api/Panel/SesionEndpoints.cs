using System.ComponentModel.DataAnnotations;
using System.Security.Claims;
using Cemaco.Api.Acceso;
using Cemaco.Domain;
using Cemaco.Infrastructure.Usuarios;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Identity;

namespace Cemaco.Api.Panel;

internal static class SesionEndpoints
{
    public static void MapSesion(this IEndpointRouteBuilder panel)
    {
        panel.MapPost("/sesion", Ingreso.EntrarAsync<Usuario>).AllowAnonymous();
        panel.MapGet("/sesion", LeerSesion);
        panel.MapDelete("/sesion", SalirAsync);
        panel.MapPut("/contrasena", CambiarContrasenaAsync);
    }

    private static Ok<SesionActual> LeerSesion(ClaimsPrincipal usuario) =>
        TypedResults.Ok(new SesionActual(usuario.Identity!.Name!, usuario.FindFirstValue(ClaimTypes.Role)!));

    private static async Task<NoContent> SalirAsync(ClaimsPrincipal actual, SignInManager<Usuario> sesiones) =>
        await Ingreso.SalirAsync((await sesiones.UserManager.GetUserAsync(actual))!, sesiones);

    private static async Task<Results<NoContent, ProblemHttpResult>> CambiarContrasenaAsync(
        CambioDeContrasena cambio,
        ClaimsPrincipal actual,
        SignInManager<Usuario> sesiones,
        CancellationToken cancelacion)
    {
        var usuario = (await sesiones.UserManager.GetUserAsync(actual))!;
        // Con la sesión no basta: podría ser alguien frente a un equipo que quedó abierto.
        if (!await Ingreso.ConfirmarContrasenaAsync(usuario, cambio.Actual, sesiones, cancelacion))
        {
            // No es 401: la sesión sigue abierta.
            return TypedResults.Problem(
                "La contraseña actual es incorrecta. Después de varios intentos hay que esperar cinco minutos.",
                statusCode: StatusCodes.Status403Forbidden);
        }

        // Cambia también el sello, así que las sesiones en otros equipos dejan de servir.
        var resultado = await sesiones.UserManager.ChangePasswordAsync(usuario, cambio.Actual, cambio.Nueva);
        if (!resultado.Succeeded)
        {
            throw new ConflictoException("Tu cuenta cambió mientras guardabas. Inténtalo otra vez.");
        }

        await sesiones.SignInAsync(usuario, isPersistent: false);
        return TypedResults.NoContent();
    }
}

public sealed record CambioDeContrasena(
    [Required(ErrorMessage = "Escribe la contraseña actual.")]
    [MaxLength(Usuario.ContrasenaMaxima, ErrorMessage = "La contraseña es demasiado larga.")]
    string Actual,
    [Required(ErrorMessage = "Escribe la contraseña nueva.")]
    [StringLength(
        Usuario.ContrasenaMaxima,
        MinimumLength = Usuario.ContrasenaMinima,
        ErrorMessage = "La contraseña nueva debe tener entre {2} y {1} caracteres.")]
    string Nueva);

internal sealed record SesionActual(string Correo, string Rol);
