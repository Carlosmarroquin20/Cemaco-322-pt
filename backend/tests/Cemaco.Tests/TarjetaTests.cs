using System.Security.Cryptography;
using Cemaco.Application.Tarjetas;
using Cemaco.Domain;
using Cemaco.Infrastructure;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace Cemaco.Tests;

public class TarjetaTests
{
    private const string Numero = "9322000000000007";

    private static readonly DateOnly _vence = new(2030, 12, 31);

    [Fact]
    public void Los_numeros_generados_pasan_la_comprobacion_de_Luhn_y_no_son_de_una_red_real()
    {
        var numeros = Enumerable.Range(0, 200).Select(_ => NumeroDeTarjeta.Generar()).ToList();

        Assert.All(numeros, numero =>
        {
            Assert.Matches("^9322[0-9]{12}$", numero);
            // La comprobación habitual: de derecha a izquierda, se duplica cada segundo dígito.
            var suma = numero.Reverse().Select((digito, i) => i % 2 == 0 ? digito - '0' : (digito - '0') * 2)
                .Sum(valor => valor > 9 ? valor - 9 : valor);
            Assert.Equal(0, suma % 10);
        });
        Assert.Equal(200, numeros.Distinct().Count());
    }

    [Theory]
    [InlineData("2026-12-20", "2030-12-31")]
    [InlineData("2028-02-29", "2032-02-29")]
    [InlineData("2027-01-31", "2031-01-31")]
    public void Vence_el_ultimo_dia_del_mes_cuatro_anos_despues(string emision, string vence) =>
        Assert.Equal(DateOnly.Parse(vence), Tarjeta.CalcularVencimiento(DateOnly.Parse(emision)));

    [Fact]
    public void Descifra_solo_para_su_dueno_y_si_nadie_cambio_los_datos()
    {
        var cifrado = CrearCifrado();
        var dueno = Guid.NewGuid();

        var guardado = cifrado.Cifrar(Numero, dueno);
        var alterado = guardado.ToArray();
        alterado[^1] ^= 1;

        Assert.Equal(Numero, cifrado.Descifrar(guardado, dueno));
        Assert.NotEqual(guardado, cifrado.Cifrar(Numero, dueno));
        Assert.Throws<AuthenticationTagMismatchException>(() => cifrado.Descifrar(guardado, Guid.NewGuid()));
        Assert.Throws<AuthenticationTagMismatchException>(() => cifrado.Descifrar(alterado, dueno));
    }

    [Fact]
    public void El_CVV_depende_del_numero_del_vencimiento_y_de_la_llave()
    {
        var cifrado = CrearCifrado();
        string[] Calcular(ICifradoDeTarjetas con, string numero, DateOnly desde) =>
            [.. Enumerable.Range(0, 5).Select(anio => con.CalcularCvv(numero, desde.AddYears(anio)))];

        var original = Calcular(cifrado, Numero, _vence);

        // Cinco a la vez: con uno solo, dos CVV distintos podrían coincidir por azar.
        Assert.All(original, cvv => Assert.Matches("^[0-9]{3}$", cvv));
        Assert.Equal(original, Calcular(CrearCifrado(), Numero, _vence));
        Assert.NotEqual(original, Calcular(cifrado, "9322000000000015", _vence));
        Assert.NotEqual(original, Calcular(cifrado, Numero, _vence.AddMonths(-1)));
        Assert.NotEqual(original, Calcular(CrearCifrado(relleno: 1), Numero, _vence));
    }

    private static ICifradoDeTarjetas CrearCifrado(byte relleno = 0)
    {
        var configuracion = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["Tarjetas:Llave"] = Convert.ToBase64String([.. Enumerable.Repeat(relleno, 32)]),
            })
            .Build();
        return new ServiceCollection()
            .AddSingleton<IConfiguration>(configuracion)
            .AddInfrastructure()
            .BuildServiceProvider()
            .GetRequiredService<ICifradoDeTarjetas>();
    }
}
