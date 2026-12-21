using Cemaco.Api.Acceso;
using Cemaco.Infrastructure.Clientes;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;

namespace Cemaco.Api.Tienda;

internal static class SesionDeCliente
{
    /// <summary>Solo mira la cookie de cliente: la del panel no sirve aquí, y la de cliente no sirve en el panel.</summary>
    public static AuthorizationPolicy Politica { get; } =
        new AuthorizationPolicyBuilder(SesionesDeClientes.Esquema).RequireAuthenticatedUser().Build();

    public static IServiceCollection AddSesionDeCliente(this IServiceCollection services)
    {
        services.AddScoped<SecurityStampValidator<Cliente>>();
        services.AddAuthentication().AddCookie(SesionesDeClientes.Esquema, options =>
        {
            CookieDeSesion.Configurar(options, "cliente");
            // Igual que en el panel: al salir deja de servir también una copia de la cookie.
            options.Events.OnValidatePrincipal =
                SecurityStampValidator.ValidateAsync<SecurityStampValidator<Cliente>>;
        });

        return services;
    }
}
