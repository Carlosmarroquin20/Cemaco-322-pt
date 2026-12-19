using System.Net;

namespace Cemaco.Tests;

public class SaludTests(ApiSinBase api) : IClassFixture<ApiSinBase>
{
    [Fact]
    public async Task Live_responde_aunque_la_base_no_este_disponible()
    {
        var respuesta = await api.CreateClient().GetAsync("/api/health/live", TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.OK, respuesta.StatusCode);
    }

    [Fact]
    public async Task Ready_responde_503_sin_detalles_si_la_base_no_esta_disponible()
    {
        var respuesta = await api.CreateClient().GetAsync("/api/health/ready", TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.ServiceUnavailable, respuesta.StatusCode);
        Assert.Equal("Unhealthy", await respuesta.Content.ReadAsStringAsync(TestContext.Current.CancellationToken));
    }
}
