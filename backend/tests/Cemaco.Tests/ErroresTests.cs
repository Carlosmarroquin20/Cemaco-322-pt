using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;

namespace Cemaco.Tests;

public class ErroresTests(ApiSinBase api) : IClassFixture<ApiSinBase>
{
    private const string DetalleInterno = "detalle interno que no debe salir";

    [Theory]
    [InlineData("Development")]
    [InlineData("Production")]
    public async Task Un_error_inesperado_no_revela_detalles(string ambiente)
    {
        var cliente = api.WithWebHostBuilder(builder => builder
            .UseEnvironment(ambiente)
            .ConfigureTestServices(services => services
                .AddSingleton<IStartupFilter, FallaAlFinal>()
                // Sin esto la petición se detiene antes, porque no tiene sesión.
                .Configure<AuthorizationOptions>(options => options.FallbackPolicy = null)))
            .CreateClient();

        var respuesta = await cliente.GetAsync("/api/no-existe", TestContext.Current.CancellationToken);
        var cuerpo = await respuesta.Content.ReadAsStringAsync(TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.InternalServerError, respuesta.StatusCode);
        Assert.Equal("application/problem+json", respuesta.Content.Headers.ContentType?.MediaType);
        Assert.Equal(["nosniff"], respuesta.Headers.GetValues("X-Content-Type-Options"));
        Assert.DoesNotContain(DetalleInterno, cuerpo);
        Assert.DoesNotContain(nameof(InvalidOperationException), cuerpo);
    }

    [Fact]
    public async Task Las_respuestas_no_revelan_el_servidor()
    {
        // El servidor en memoria nunca envía esta cabecera; hace falta Kestrel de verdad.
        using var apiConKestrel = new ApiSinBase();
        apiConKestrel.UseKestrel(0);

        var respuesta = await apiConKestrel.CreateClient().GetAsync("/api/health/live", TestContext.Current.CancellationToken);

        Assert.False(respuesta.Headers.Contains("Server"));
    }

    [Fact]
    public async Task Rechaza_un_cuerpo_demasiado_grande()
    {
        // El límite lo aplica Kestrel; el servidor en memoria lo ignora.
        using var apiConKestrel = new ApiSinBase();
        apiConKestrel.UseKestrel(0);

        var respuesta = await apiConKestrel.CreateClient().PostAsJsonAsync(
            "/api/panel/sesion", new { Correo = new string('a', 65 * 1024) }, TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.RequestEntityTooLarge, respuesta.StatusCode);
    }

    // Agrega un paso que falla al final del pipeline, para no tener un endpoint de prueba en la API.
    private sealed class FallaAlFinal : IStartupFilter
    {
        public Action<IApplicationBuilder> Configure(Action<IApplicationBuilder> next) => app =>
        {
            next(app);
            app.Run(_ => throw new InvalidOperationException(DetalleInterno));
        };
    }
}
