using Cemaco.Api.Acceso;
using Cemaco.Domain;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.CookiePolicy;
using Microsoft.AspNetCore.Identity;

namespace Cemaco.Api.Panel;

internal static class SesionDelPanel
{
    /// <summary>Solo acepta la cookie del panel y uno de sus dos roles, aunque cambie el esquema por defecto.</summary>
    public static AuthorizationPolicy Politica { get; } =
        new AuthorizationPolicyBuilder(IdentityConstants.ApplicationScheme)
            .RequireAuthenticatedUser()
            .RequireRole(nameof(Rol.Administrador), nameof(Rol.Colaborador))
            .Build();

    public static IServiceCollection AddSesionDelPanel(this IServiceCollection services)
    {
        services.AddAuthentication(IdentityConstants.ApplicationScheme)
            // Identity falla al rechazar una cookie si no están registradas también las que aquí no se usan.
            .AddIdentityCookies(cookies => cookies.ApplicationCookie!.Configure(options =>
                CookieDeSesion.Configurar(options, "panel")));

        // Se comprueba en cada petición para que una cookie copiada deje de servir al salir.
        services.Configure<SecurityStampValidatorOptions>(options => options.ValidationInterval = TimeSpan.Zero);

        services.AddAntiforgery(options => options.Cookie.Name = "__Host-csrf");
        services.Configure<CookiePolicyOptions>(options =>
        {
            options.HttpOnly = HttpOnlyPolicy.Always;
            options.Secure = CookieSecurePolicy.Always;
            options.MinimumSameSitePolicy = SameSiteMode.Strict;
        });

        // Todo exige sesión del panel. Un endpoint público se marca con AllowAnonymous.
        services.AddAuthorizationBuilder()
            .SetFallbackPolicy(new AuthorizationPolicyBuilder().RequireAuthenticatedUser().Build());

        return services;
    }

    public static void MapPanel(this IEndpointRouteBuilder app)
    {
        var panel = app.MapGroup("/api/panel").RequireAuthorization(Politica).ConTokenCsrf();

        panel.MapSesion();
        panel.MapProductos();
        panel.MapImagenes();
        panel.MapCategorias();
        panel.MapPedidos();
        panel.MapReclamos();
        panel.MapHistorial();
        panel.MapUsuarios();
    }
}
