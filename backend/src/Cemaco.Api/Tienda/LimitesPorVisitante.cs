using System.Globalization;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.AspNetCore.RateLimiting;

namespace Cemaco.Api.Tienda;

/// <summary>Frenan a quien repite una petición costosa, sin afectar a los demás.</summary>
internal static class LimitesPorVisitante
{
    /// <summary>Cada mensaje cuesta dinero: sin límite, una sola persona podría gastar el tope del día.</summary>
    public const string Asistente = "asistente";

    /// <summary>Consulta de disponibilidad: evita saturar la base sin consumir el cupo de mensajes.</summary>
    public const string AsistenteEstado = "asistente-estado";

    /// <summary>Entrar y crear cuentas: frena a quien prueba contraseñas en muchas cuentas o las crea en masa.</summary>
    public const string Cuentas = "cuentas";

    /// <summary>Frena a quien, con una sesión robada, prueba a adivinar los datos de la tarjeta.</summary>
    public const string Pagos = "pagos";

    public static IServiceCollection AddLimitesPorVisitante(this IServiceCollection services)
    {
        // La API solo es accesible desde el frontend, que reemplaza esta cabecera por la dirección real del
        // visitante. Por eso se acepta de cualquier origen, y la conexión no sirve: siempre es el frontend.
        services.Configure<ForwardedHeadersOptions>(options =>
        {
            options.ForwardedHeaders = ForwardedHeaders.XForwardedFor;
            options.KnownIPNetworks.Clear();
            options.KnownProxies.Clear();
        });

        return services.AddRateLimiter(options =>
        {
            options.Agregar(Asistente, porMinuto: 20, porHora: 200);
            options.Agregar(AsistenteEstado, porMinuto: 60, porHora: 300);
            options.Agregar(Cuentas, porMinuto: 10, porHora: 60);
            options.Agregar(Pagos, porMinuto: 10, porHora: 60);
            options.OnRejected = async (contexto, _) =>
            {
                if (contexto.Lease.TryGetMetadata(MetadataName.RetryAfter, out var espera))
                {
                    contexto.HttpContext.Response.Headers.RetryAfter =
                        Math.Ceiling(espera.TotalSeconds).ToString(CultureInfo.InvariantCulture);
                }

                await TypedResults.Problem(
                    "Hiciste muchos intentos seguidos. Espera un momento y vuelve a intentarlo.",
                    statusCode: StatusCodes.Status429TooManyRequests).ExecuteAsync(contexto.HttpContext);
            };
        });
    }

    private static void Agregar(this RateLimiterOptions options, string politica, int porMinuto, int porHora) =>
        options.AddPolicy(politica, contexto => RateLimitPartition.Get(
            contexto.Connection.RemoteIpAddress?.ToString() ?? "",
            _ => RateLimiter.CreateChained(
                CrearVentana(porMinuto, TimeSpan.FromMinutes(1)),
                CrearVentana(porHora, TimeSpan.FromHours(1)))));

    private static FixedWindowRateLimiter CrearVentana(int peticiones, TimeSpan duracion) =>
        new(new() { PermitLimit = peticiones, Window = duracion });
}
