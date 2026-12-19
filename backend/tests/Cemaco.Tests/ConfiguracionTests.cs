using Microsoft.Extensions.Options;

namespace Cemaco.Tests;

public class ConfiguracionTests
{
    [Fact]
    public void Sin_cadena_de_conexion_la_API_no_arranca_y_dice_que_falta()
    {
        using var api = new ApiSinBase()
            .WithWebHostBuilder(builder => builder.UseSetting("Database:ConnectionString", ""));

        var error = Assert.Throws<OptionsValidationException>(() => api.CreateClient());

        Assert.Contains("Database__ConnectionString", error.Message);
    }

    [Theory]
    [InlineData("")]
    [InlineData("/carpeta-que-no-existe")]
    public void Sin_una_carpeta_para_las_imagenes_la_API_no_arranca_y_dice_que_falta(string carpeta)
    {
        using var api = new ApiSinBase()
            .WithWebHostBuilder(builder => builder.UseSetting("Imagenes:Carpeta", carpeta));

        var error = Assert.Throws<OptionsValidationException>(() => api.CreateClient());

        Assert.Contains("Imagenes__Carpeta", error.Message);
    }
}
