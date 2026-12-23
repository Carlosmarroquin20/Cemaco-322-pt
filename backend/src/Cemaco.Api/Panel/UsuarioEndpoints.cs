using System.Security.Claims;
using Cemaco.Api.Acceso;
using Cemaco.Application.Usuarios;
using Cemaco.Domain;
using Microsoft.AspNetCore.Http.HttpResults;

namespace Cemaco.Api.Panel;

internal static class UsuarioEndpoints
{
    public static void MapUsuarios(this IEndpointRouteBuilder panel)
    {
        var usuarios = panel.MapGroup("/usuarios")
            .RequireAuthorization(politica => politica.RequireRole(nameof(Rol.Administrador)));

        usuarios.MapGet("/", ListarAsync);
        usuarios.MapPost("/", CrearAsync);
        usuarios.MapPut("/{id:guid}/suspension", SuspenderAsync);
        usuarios.MapDelete("/{id:guid}/suspension", ReactivarAsync);
    }

    private static async Task<Ok<IReadOnlyList<UsuarioDelPanel>>> ListarAsync(
        UsuarioService usuarios, CancellationToken cancelacion) =>
        TypedResults.Ok(await usuarios.ListarAsync(cancelacion));

    private static async Task<Ok<UsuarioDelPanel>> CrearAsync(
        CuentaNueva cuenta, ClaimsPrincipal responsable, UsuarioService usuarios) =>
        TypedResults.Ok(await usuarios.CrearColaboradorAsync(
            cuenta.Correo, cuenta.Contrasena, responsable.Identity!.Name!));

    private static Task<Results<Ok<UsuarioDelPanel>, NotFound>> SuspenderAsync(
        Guid id, ClaimsPrincipal responsable, UsuarioService usuarios, CancellationToken cancelacion) =>
        CambiarAsync(id, suspendido: true, responsable, usuarios, cancelacion);

    private static Task<Results<Ok<UsuarioDelPanel>, NotFound>> ReactivarAsync(
        Guid id, ClaimsPrincipal responsable, UsuarioService usuarios, CancellationToken cancelacion) =>
        CambiarAsync(id, suspendido: false, responsable, usuarios, cancelacion);

    private static async Task<Results<Ok<UsuarioDelPanel>, NotFound>> CambiarAsync(
        Guid id, bool suspendido, ClaimsPrincipal responsable, UsuarioService usuarios, CancellationToken cancelacion) =>
        await usuarios.CambiarSuspensionAsync(id, suspendido, responsable.Identity!.Name!, cancelacion) is { } usuario
            ? TypedResults.Ok(usuario)
            : TypedResults.NotFound();
}
