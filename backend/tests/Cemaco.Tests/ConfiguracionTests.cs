using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.Options;

namespace Cemaco.Tests;

public class ConfiguracionTests
{
    [Fact]
    public void Sin_cadena_de_conexion_la_API_no_arranca_y_dice_que_falta()
    {
        using var api = new WebApplicationFactory<Program>()
            .WithWebHostBuilder(builder => builder.UseSetting("Database:ConnectionString", ""));

        var error = Assert.Throws<OptionsValidationException>(() => api.CreateClient());

        Assert.Contains("Database__ConnectionString", error.Message);
    }
}
