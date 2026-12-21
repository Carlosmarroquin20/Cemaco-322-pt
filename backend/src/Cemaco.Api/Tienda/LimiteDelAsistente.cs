using System.Globalization;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.HttpOverrides;

namespace Cemaco.Api.Tienda;

/// <summary>
/// Cada mensaje al asistente cuesta dinero. Este límite reparte el tope diario entre visitantes: sin él, una sola
/// persona podría gastarlo y dejar a los demás sin asistente.
/// </summary>
internal static class LimiteDelAsistente
{
    public const string Politica = "asistente";
    public const int MensajesPorMinuto = 20;
    public const int MensajesPorHora = 200;

    public static IServiceCollection AddLimiteDelAsistente(this IServiceCollection services)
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
            options.AddPolicy(Politica, contexto => RateLimitPartition.Get(
                contexto.Connection.RemoteIpAddress?.ToString() ?? "",
                _ => RateLimiter.CreateChained(
                    new FixedWindowRateLimiter(new()
                    {
                        PermitLimit = MensajesPorMinuto,
                        Window = TimeSpan.FromMinutes(1),
                    }),
                    new FixedWindowRateLimiter(new()
                    {
                        PermitLimit = MensajesPorHora,
                        Window = TimeSpan.FromHours(1),
                    }))));
            options.OnRejected = async (contexto, _) =>
            {
                if (contexto.Lease.TryGetMetadata(MetadataName.RetryAfter, out var espera))
                {
                    contexto.HttpContext.Response.Headers.RetryAfter =
                        Math.Ceiling(espera.TotalSeconds).ToString(CultureInfo.InvariantCulture);
                }

                await TypedResults.Problem(
                    "Enviaste muchos mensajes seguidos. Espera un momento y vuelve a intentarlo.",
                    statusCode: StatusCodes.Status429TooManyRequests).ExecuteAsync(contexto.HttpContext);
            };
        });
    }
}
