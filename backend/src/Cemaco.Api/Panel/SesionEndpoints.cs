using System.Security.Claims;
using Cemaco.Api.Acceso;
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
    }

    private static Ok<SesionActual> LeerSesion(ClaimsPrincipal usuario) =>
        TypedResults.Ok(new SesionActual(usuario.Identity!.Name!, usuario.FindFirstValue(ClaimTypes.Role)!));

    private static async Task<NoContent> SalirAsync(ClaimsPrincipal actual, SignInManager<Usuario> sesiones) =>
        await Ingreso.SalirAsync((await sesiones.UserManager.GetUserAsync(actual))!, sesiones);
}

internal sealed record SesionActual(string Correo, string Rol);
