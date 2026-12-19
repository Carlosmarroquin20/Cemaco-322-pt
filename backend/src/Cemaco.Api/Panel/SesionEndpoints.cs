using System.ComponentModel.DataAnnotations;
using System.Security.Claims;
using Cemaco.Infrastructure.Usuarios;
using Microsoft.AspNetCore.Antiforgery;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Identity;

namespace Cemaco.Api.Panel;

internal static class SesionEndpoints
{
    // De uno en uno: si llegan varios intentos juntos, todos pasarían antes de que se cuente el primer fallo.
    // También evita que un ataque acapare el procesador, porque comprobar una contraseña es costoso a propósito.
    private static readonly SemaphoreSlim _turno = new(1);

    public static void MapSesion(this IEndpointRouteBuilder panel)
    {
        panel.MapGet("/csrf", CrearTokenCsrf).AllowAnonymous();
        panel.MapPost("/sesion", EntrarAsync).AllowAnonymous();
        panel.MapGet("/sesion", LeerSesion);
        panel.MapDelete("/sesion", SalirAsync);
    }

    private static Ok<TokenCsrf> CrearTokenCsrf(HttpContext context, IAntiforgery antiforgery) =>
        TypedResults.Ok(new TokenCsrf(antiforgery.GetAndStoreTokens(context).RequestToken!));

    private static async Task<Results<NoContent, ProblemHttpResult>> EntrarAsync(
        Credenciales credenciales,
        SignInManager<Usuario> sesiones,
        IPasswordHasher<Usuario> hasher,
        CancellationToken cancelacion)
    {
        await _turno.WaitAsync(cancelacion);
        try
        {
            var usuario = await sesiones.UserManager.FindByNameAsync(credenciales.Correo);
            if (usuario is null || await sesiones.UserManager.IsLockedOutAsync(usuario))
            {
                // Cuesta lo mismo que comprobar una contraseña: el tiempo no revela si la cuenta existe.
                hasher.HashPassword(usuario!, credenciales.Contrasena);
                return Rechazar();
            }

            var resultado = await sesiones.PasswordSignInAsync(
                usuario, credenciales.Contrasena, isPersistent: false, lockoutOnFailure: true);

            return resultado.Succeeded ? TypedResults.NoContent() : Rechazar();
        }
        finally
        {
            _turno.Release();
        }
    }

    private static Ok<SesionActual> LeerSesion(ClaimsPrincipal usuario) =>
        TypedResults.Ok(new SesionActual(usuario.Identity!.Name!, usuario.FindFirstValue(ClaimTypes.Role)!));

    private static async Task<NoContent> SalirAsync(ClaimsPrincipal actual, SignInManager<Usuario> sesiones)
    {
        var usuario = await sesiones.UserManager.GetUserAsync(actual);
        // Borrar la cookie solo afecta a este navegador; cambiar el sello invalida todas las copias.
        var resultado = await sesiones.UserManager.UpdateSecurityStampAsync(usuario!);
        if (!resultado.Succeeded)
        {
            throw new InvalidOperationException("No se pudo invalidar la sesión.");
        }

        await sesiones.SignOutAsync();
        return TypedResults.NoContent();
    }

    // Un solo mensaje para correo inexistente, contraseña incorrecta y cuenta bloqueada.
    private static ProblemHttpResult Rechazar() => TypedResults.Problem(
        "Correo o contraseña incorrectos. Después de varios intentos hay que esperar cinco minutos.",
        statusCode: StatusCodes.Status401Unauthorized);
}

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

internal sealed record SesionActual(string Correo, string Rol);

internal sealed record TokenCsrf(string Token);
