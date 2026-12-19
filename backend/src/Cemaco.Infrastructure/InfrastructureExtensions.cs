using Cemaco.Infrastructure.Usuarios;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;

namespace Cemaco.Infrastructure;

public static class InfrastructureExtensions
{
    public static IServiceCollection AddInfrastructure(this IServiceCollection services)
    {
        services.AddOptions<DatabaseOptions>()
            .BindConfiguration("Database")
            .ValidateDataAnnotations()
            .ValidateOnStart();

        services.AddDbContext<CemacoDbContext>((provider, options) => options
            .UseNpgsql(provider.GetRequiredService<IOptions<DatabaseOptions>>().Value.ConnectionString)
            .UseSeeding((db, _) => provider.GetRequiredService<CuentasIniciales>().Crear(db)));

        services.AddHealthChecks().AddDbContextCheck<CemacoDbContext>();

        services.AddIdentityCore<Usuario>()
            .AddEntityFrameworkStores<CemacoDbContext>()
            .AddClaimsPrincipalFactory<UsuarioClaimsFactory>()
            .AddSignInManager();
        // Lo que recomienda OWASP para PBKDF2-HMAC-SHA512; el valor de Identity es 100 000.
        services.Configure<PasswordHasherOptions>(options => options.IterationCount = 220_000);

        // Firman las cookies. En la base sobreviven a un reinicio; los contenedores no guardan archivos.
        services.AddDataProtection().PersistKeysToDbContext<CemacoDbContext>();

        services.AddOptions<CuentasInicialesOptions>().BindConfiguration("CuentasIniciales");
        services.AddScoped<CuentasIniciales>();

        return services;
    }
}
