using System.Security.Cryptography;

namespace Cemaco.Domain;

public static class NumeroDeTarjeta
{
    public const int Largo = 16;

    // Ninguna red de pago real emite tarjetas que empiecen con 9: el número no puede ser de una persona.
    private const string Prefijo = "9322";

    public static string Generar()
    {
        var sinVerificador = Prefijo + RandomNumberGenerator.GetString("0123456789", Largo - Prefijo.Length - 1);
        return sinVerificador + CalcularVerificador(sinVerificador);
    }

    /// <summary>El último dígito de toda tarjeta (algoritmo de Luhn). Permite detectar un número mal escrito.</summary>
    private static int CalcularVerificador(string digitos)
    {
        var suma = 0;
        for (var posicion = 0; posicion < digitos.Length; posicion++)
        {
            var digito = digitos[^(posicion + 1)] - '0';
            // Se duplica uno sí y uno no, desde la derecha. Si pasa de 9, se suman sus dos cifras.
            var valor = posicion % 2 == 0 ? digito * 2 : digito;
            suma += valor > 9 ? valor - 9 : valor;
        }

        return (10 - suma % 10) % 10;
    }
}
