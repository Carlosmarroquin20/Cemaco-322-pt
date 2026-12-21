using Microsoft.AspNetCore.Antiforgery;
using Microsoft.AspNetCore.Http.HttpResults;

namespace Cemaco.Api.Acceso;

internal static class ProteccionCsrf
{
    /// <summary>Exige el token en todo lo que modifica datos y agrega la ruta que lo entrega.</summary>
    public static RouteGroupBuilder ConTokenCsrf(this RouteGroupBuilder grupo)
    {
        grupo.AddEndpointFilter(ExigirTokenAsync);
        // El token queda atado a la sesión del grupo: el del panel no sirve en la tienda, ni al revés.
        grupo.MapGet("/csrf", CrearToken).AllowAnonymous();
        return grupo;
    }

    private static Ok<TokenCsrf> CrearToken(HttpContext context, IAntiforgery antiforgery) =>
        TypedResults.Ok(new TokenCsrf(antiforgery.GetAndStoreTokens(context).RequestToken!));

    // ASP.NET Core solo rechaza por su cuenta los formularios sin token, no las peticiones JSON.
    private static async ValueTask<object?> ExigirTokenAsync(
        EndpointFilterInvocationContext context, EndpointFilterDelegate next)
    {
        var antiforgery = context.HttpContext.RequestServices.GetRequiredService<IAntiforgery>();

        return await antiforgery.IsRequestValidAsync(context.HttpContext)
            ? await next(context)
            : TypedResults.Problem("Falta el token CSRF o ya no es válido.", statusCode: StatusCodes.Status400BadRequest);
    }
}

internal sealed record TokenCsrf(string Token);
