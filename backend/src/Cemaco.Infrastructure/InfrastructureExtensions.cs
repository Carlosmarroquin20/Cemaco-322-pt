using Cemaco.Application.Asistente;
using Cemaco.Application.Carrito;
using Cemaco.Application.Categorias;
using Cemaco.Application.Productos;
using Cemaco.Infrastructure.Asistente;
using Cemaco.Infrastructure.Categorias;
using Cemaco.Infrastructure.Productos;
using Cemaco.Infrastructure.Usuarios;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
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

        // El nombre de usuario es el correo. Por defecto Identity prohíbe caracteres válidos, como el apóstrofo,
        // y entonces no guarda los intentos fallidos ni el cierre de sesión.
        services.AddIdentityCore<Usuario>(options => options.User.AllowedUserNameCharacters = "")
            .AddEntityFrameworkStores<CemacoDbContext>()
            .AddClaimsPrincipalFactory<UsuarioClaimsFactory>()
            .AddSignInManager();
        // Lo que recomienda OWASP para PBKDF2-HMAC-SHA512; el valor de Identity es 100 000.
        services.Configure<PasswordHasherOptions>(options => options.IterationCount = 220_000);

        // Firman las cookies. En la base sobreviven a un reinicio; los contenedores no guardan archivos.
        services.AddDataProtection().PersistKeysToDbContext<CemacoDbContext>();

        services.AddOptions<CuentasInicialesOptions>().BindConfiguration("CuentasIniciales");
        services.AddScoped<CuentasIniciales>();

        services.AddScoped<IProductoRepository, ProductoRepository>();
        services.AddScoped<ProductoService>();
        services.AddScoped<CarritoService>();
        services.AddScoped<ICategoriaRepository, CategoriaRepository>();
        services.AddScoped<CategoriaService>();

        services.AddOptions<AsistenteOptions>().BindConfiguration("Asistente");
        services.AddSingleton<IModeloDelAsistente, ModeloGemini>();
        services.AddScoped<IGastoDelAsistenteRepository, GastoDelAsistenteRepository>();
        services.AddScoped<AsistenteService>();
        services.TryAddSingleton(TimeProvider.System);

        services.AddOptions<ImagenesOptions>()
            .BindConfiguration("Imagenes")
            .Validate(options => Directory.Exists(options.Carpeta), "Imagenes__Carpeta debe indicar una carpeta que exista.")
            .ValidateOnStart();
        services.AddSingleton<IImagenStorage, ImagenStorage>();
        services.AddSingleton<IConversorDeImagenes, ConversorDeImagenes>();
        services.AddScoped<ImagenService>();

        return services;
    }
}
