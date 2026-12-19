using System.Net;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;

namespace Cemaco.Tests;

public class ErroresTests(ApiSinBase api) : IClassFixture<ApiSinBase>
{
    private const string DetalleInterno = "detalle interno que no debe salir";

    [Fact]
    public async Task Una_ruta_inexistente_responde_ProblemDetails()
    {
        var respuesta = await api.CreateClient().GetAsync("/api/no-existe", TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.NotFound, respuesta.StatusCode);
        Assert.Equal("application/problem+json", respuesta.Content.Headers.ContentType?.MediaType);
    }

    [Theory]
    [InlineData("Development")]
    [InlineData("Production")]
    public async Task Un_error_inesperado_no_revela_detalles(string ambiente)
    {
        var cliente = api.WithWebHostBuilder(builder => builder
            .UseEnvironment(ambiente)
            .ConfigureTestServices(services => services.AddSingleton<IStartupFilter, FallaAlFinal>()))
            .CreateClient();

        var respuesta = await cliente.GetAsync("/api/no-existe", TestContext.Current.CancellationToken);
        var cuerpo = await respuesta.Content.ReadAsStringAsync(TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.InternalServerError, respuesta.StatusCode);
        Assert.Equal("application/problem+json", respuesta.Content.Headers.ContentType?.MediaType);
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
