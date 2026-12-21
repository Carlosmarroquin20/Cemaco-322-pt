using Cemaco.Infrastructure;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;

namespace Cemaco.Tests;

/// <summary>Lo que se revisa al arrancar. Si algo falta, la API no arranca.</summary>
public class ConfiguracionTests
{
    [Fact]
    public void Con_todo_configurado_no_hay_errores() => Validar([]);

    [Theory]
    [InlineData("Database:ConnectionString", "", "Database__ConnectionString")]
    [InlineData("Imagenes:Carpeta", "", "Imagenes__Carpeta")]
    [InlineData("Imagenes:Carpeta", "/carpeta-que-no-existe", "Imagenes__Carpeta")]
    [InlineData("Tarjetas:Llave", "", "Tarjetas__Llave")]
    [InlineData("Tarjetas:Llave", "no es base64", "Tarjetas__Llave")]
    [InlineData("Tarjetas:Llave", "ZGVtYXNpYWRvLWNvcnRh", "Tarjetas__Llave")]
    public void Si_falta_algo_dice_que_variable_es(string opcion, string valor, string variable)
    {
        var error = Assert.Throws<OptionsValidationException>(() => Validar(new() { [opcion] = valor }));

        Assert.Contains(variable, error.Message);
    }

    // Usa el mismo validador que la API al arrancar. Arrancarla completa hacía fallar la prueba a veces:
    // WebApplicationFactory podía cerrarla antes de leer el error.
    private static void Validar(Dictionary<string, string?> cambios)
    {
        var configuracion = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["Database:ConnectionString"] = "Host=127.0.0.1",
                ["Imagenes:Carpeta"] = Path.GetTempPath(),
                ["Tarjetas:Llave"] = ApiConBase.LlaveDeTarjetas,
            })
            .AddInMemoryCollection(cambios)
            .Build();
        using var provider = new ServiceCollection()
            .AddSingleton<IConfiguration>(configuracion)
            .AddInfrastructure()
            .BuildServiceProvider();

        provider.GetRequiredService<IStartupValidator>().Validate();
    }
}
