using Cemaco.Application.Asistente;
using Cemaco.Application.Carrito;
using Cemaco.Application.Categorias;
using Cemaco.Application.Historial;
using Cemaco.Application.Pedidos;
using Cemaco.Application.Productos;
using Cemaco.Application.Reclamos;
using Cemaco.Application.Tarjetas;
using Cemaco.Application.Usuarios;
using Cemaco.Infrastructure.Asistente;
using Cemaco.Infrastructure.Categorias;
using Cemaco.Infrastructure.Clientes;
using Cemaco.Infrastructure.Historial;
using Cemaco.Infrastructure.Pedidos;
using Cemaco.Infrastructure.Productos;
using Cemaco.Infrastructure.Reclamos;
using Cemaco.Infrastructure.Tarjetas;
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
            .UseNpgsql(
                provider.GetRequiredService<IOptions<DatabaseOptions>>().Value.ConnectionString,
                // Un pedido trae pocas líneas y pocos cambios: no hace falta una consulta para cada lista.
                npgsql => npgsql.UseQuerySplittingBehavior(QuerySplittingBehavior.SingleQuery))
            .UseSeeding((db, _) => provider.GetRequiredService<CuentasIniciales>().Crear(db)));

        services.AddHealthChecks().AddDbContextCheck<CemacoDbContext>();

        // El nombre de usuario es el correo. Por defecto Identity prohíbe caracteres válidos, como el apóstrofo,
        // y entonces no guarda los intentos fallidos ni el cierre de sesión.
        services.AddIdentityCore<Usuario>(options => options.User.AllowedUserNameCharacters = "")
            .AddEntityFrameworkStores<CemacoDbContext>()
            .AddClaimsPrincipalFactory<UsuarioClaimsFactory>()
            .AddSignInManager();
        // Sin AddSignInManager: registraría otra vez el validador de sesiones y reemplazaría al del panel.
        services.AddIdentityCore<Cliente>().AddEntityFrameworkStores<CemacoDbContext>();
        services.AddScoped<SignInManager<Cliente>, SesionesDeClientes>();
        services.AddScoped<CuentasDeClientes>();
        // Solo se exige el largo: obligar a poner símbolos lleva a contraseñas fáciles de adivinar, como "Clave123!".
        services.Configure<IdentityOptions>(options => options.Password = new()
        {
            RequiredLength = Usuario.ContrasenaMinima,
            RequireDigit = false,
            RequireLowercase = false,
            RequireUppercase = false,
            RequireNonAlphanumeric = false,
        });
        // Lo que recomienda OWASP para PBKDF2-HMAC-SHA512; el valor de Identity es 100 000.
        services.Configure<PasswordHasherOptions>(options => options.IterationCount = 220_000);

        // Firman las cookies. En la base sobreviven a un reinicio; los contenedores no guardan archivos.
        services.AddDataProtection().PersistKeysToDbContext<CemacoDbContext>();

        services.AddOptions<CuentasInicialesOptions>().BindConfiguration("CuentasIniciales");
        services.AddScoped<CuentasIniciales>();
        services.AddScoped<IUsuarioRepository, UsuarioRepository>();
        services.AddScoped<UsuarioService>();

        services.AddScoped<IProductoRepository, ProductoRepository>();
        services.AddScoped<ProductoService>();
        services.AddScoped<CarritoService>();
        services.AddScoped<ICategoriaRepository, CategoriaRepository>();
        services.AddScoped<CategoriaService>();
        services.AddScoped<IHistorialRepository, HistorialRepository>();

        services.AddOptions<TarjetasOptions>()
            .BindConfiguration("Tarjetas")
            .Validate(options => options.EsValida(), "Falta la variable de entorno Tarjetas__Llave o no son 32 bytes en base64.")
            .ValidateOnStart();
        services.AddSingleton<ICifradoDeTarjetas, CifradoDeTarjetas>();
        services.AddScoped<ITarjetaRepository, TarjetaRepository>();
        services.AddScoped<TarjetaService>();
        services.AddScoped<IPedidoRepository, PedidoRepository>();
        services.AddScoped<PedidoService>();
        services.AddScoped<SeguimientoService>();
        services.AddScoped<IReclamoRepository, ReclamoRepository>();
        services.AddScoped<ReclamoService>();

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
