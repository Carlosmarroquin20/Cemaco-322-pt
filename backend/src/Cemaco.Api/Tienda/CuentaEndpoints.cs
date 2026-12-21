using System.ComponentModel.DataAnnotations;
using System.Security.Claims;
using Cemaco.Api.Acceso;
using Cemaco.Application.Tarjetas;
using Cemaco.Infrastructure.Clientes;
using Cemaco.Infrastructure.Usuarios;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Identity;

namespace Cemaco.Api.Tienda;

internal static class CuentaEndpoints
{
    public static void MapCuenta(this IEndpointRouteBuilder app)
    {
        var cuenta = app.MapGroup("/api/cuenta").RequireAuthorization(SesionDeCliente.Politica).ConTokenCsrf();

        cuenta.MapPost("/", CrearAsync).AllowAnonymous().RequireRateLimiting(LimitesPorVisitante.Cuentas);
        cuenta.MapPost("/sesion", Ingreso.EntrarAsync<Cliente>)
            .AllowAnonymous().RequireRateLimiting(LimitesPorVisitante.Cuentas);
        // Pública: el header de la tienda pregunta en cada página, y no tener sesión no es un error.
        cuenta.MapGet("/sesion", LeerSesion).AllowAnonymous();
        cuenta.MapDelete("/sesion", SalirAsync);
        cuenta.MapGet("/tarjeta", VerTarjetaAsync);
        cuenta.MapPost("/tarjeta/datos", RevelarTarjetaAsync);
    }

    private static async Task<NoContent> CrearAsync(
        CuentaNueva cuenta, CuentasDeClientes cuentas, SignInManager<Cliente> sesiones)
    {
        var cliente = await cuentas.CrearAsync(cuenta.Correo, cuenta.Contrasena);
        await sesiones.SignInAsync(cliente, isPersistent: false);
        return TypedResults.NoContent();
    }

    private static Ok<SesionDelCliente> LeerSesion(ClaimsPrincipal cliente) =>
        TypedResults.Ok(new SesionDelCliente(cliente.Identity?.Name));

    private static async Task<NoContent> SalirAsync(ClaimsPrincipal actual, SignInManager<Cliente> sesiones) =>
        await Ingreso.SalirAsync((await sesiones.UserManager.GetUserAsync(actual))!, sesiones);

    private static async Task<Ok<TarjetaDelCliente>> VerTarjetaAsync(
        ClaimsPrincipal cliente, TarjetaService tarjetas, CancellationToken cancelacion) =>
        TypedResults.Ok(await tarjetas.VerAsync(LeerId(cliente), cancelacion));

    private static async Task<Results<Ok<DatosDeTarjeta>, ProblemHttpResult>> RevelarTarjetaAsync(
        Confirmacion confirmacion,
        ClaimsPrincipal actual,
        SignInManager<Cliente> sesiones,
        TarjetaService tarjetas,
        HttpResponse respuesta,
        CancellationToken cancelacion)
    {
        var cliente = (await sesiones.UserManager.GetUserAsync(actual))!;
        if (!await Ingreso.ConfirmarContrasenaAsync(cliente, confirmacion.Contrasena, sesiones, cancelacion))
        {
            // No es 401: la sesión sigue abierta.
            return TypedResults.Problem(
                "Contraseña incorrecta. Después de varios intentos hay que esperar cinco minutos.",
                statusCode: StatusCodes.Status403Forbidden);
        }

        // Que ni el navegador ni un intermediario guarden una copia.
        respuesta.Headers.CacheControl = "no-store";
        return TypedResults.Ok(await tarjetas.RevelarAsync(cliente.Id, cancelacion));
    }

    // Siempre de la sesión y nunca de la petición: así nadie puede pedir la tarjeta de otro.
    private static Guid LeerId(ClaimsPrincipal cliente) =>
        Guid.Parse(cliente.FindFirstValue(ClaimTypes.NameIdentifier)!);
}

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

public sealed record Confirmacion(
    [Required(ErrorMessage = "Escribe la contraseña.")]
    [MaxLength(Usuario.ContrasenaMaxima, ErrorMessage = "La contraseña es demasiado larga.")]
    string Contrasena);

/// <param name="Correo">Nulo si nadie ha entrado.</param>
internal sealed record SesionDelCliente(string? Correo);
