using Microsoft.AspNetCore.Antiforgery;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.CookiePolicy;
using Microsoft.AspNetCore.Identity;

namespace Cemaco.Api.Panel;

internal static class SesionDelPanel
{
    public static IServiceCollection AddSesionDelPanel(this IServiceCollection services)
    {
        services.AddAuthentication(IdentityConstants.ApplicationScheme)
            // Identity falla al rechazar una cookie si no están registradas también las que aquí no se usan.
            .AddIdentityCookies(cookies => cookies.ApplicationCookie!.Configure(options =>
            {
                // Con el prefijo __Host-, el navegador rechaza la cookie si no es Secure o si viene de un subdominio.
                options.Cookie.Name = "__Host-panel";
                options.ExpireTimeSpan = TimeSpan.FromHours(8);
                options.SlidingExpiration = false;
                // Una API responde con un código; a qué pantalla ir lo decide el frontend.
                options.Events.OnRedirectToLogin = context => Responder(context.Response, StatusCodes.Status401Unauthorized);
                options.Events.OnRedirectToAccessDenied = context => Responder(context.Response, StatusCodes.Status403Forbidden);
            }));

        // Se comprueba en cada petición para que una cookie copiada deje de servir al salir.
        services.Configure<SecurityStampValidatorOptions>(options => options.ValidationInterval = TimeSpan.Zero);

        services.AddAntiforgery(options => options.Cookie.Name = "__Host-csrf");
        services.Configure<CookiePolicyOptions>(options =>
        {
            options.HttpOnly = HttpOnlyPolicy.Always;
            options.Secure = CookieSecurePolicy.Always;
            options.MinimumSameSitePolicy = SameSiteMode.Strict;
        });

        // Todo exige sesión. Un endpoint público se marca con AllowAnonymous.
        services.AddAuthorizationBuilder()
            .SetFallbackPolicy(new AuthorizationPolicyBuilder().RequireAuthenticatedUser().Build());

        return services;
    }

    public static void MapPanel(this IEndpointRouteBuilder app)
    {
        var panel = app.MapGroup("/api/panel").AddEndpointFilter(ExigirTokenCsrf);

        panel.MapSesion();
        panel.MapProductos();
        panel.MapImagenes();
        panel.MapCategorias();
    }

    // ASP.NET Core solo rechaza por su cuenta los formularios sin token, no las peticiones JSON.
    private static async ValueTask<object?> ExigirTokenCsrf(
        EndpointFilterInvocationContext context, EndpointFilterDelegate next)
    {
        var antiforgery = context.HttpContext.RequestServices.GetRequiredService<IAntiforgery>();

        return await antiforgery.IsRequestValidAsync(context.HttpContext)
            ? await next(context)
            : TypedResults.Problem("Falta el token CSRF o ya no es válido.", statusCode: StatusCodes.Status400BadRequest);
    }

    private static Task Responder(HttpResponse respuesta, int codigo)
    {
        respuesta.StatusCode = codigo;
        return Task.CompletedTask;
    }
}
