using System.Globalization;
using System.Text;

namespace Cemaco.Application.Asistente;

/// <summary>
/// Responde saludos, agradecimientos y despedidas breves sin llamar al modelo ni consumir tokens.
/// Solo coincide cuando el mensaje es únicamente cortesía; si incluye una consulta real, pasa al modelo.
/// </summary>
internal static class RespuestasRapidas
{
    private const int LargoMaximo = 40;

    private const string Saludo =
        "¡Hola! Con gusto te ayudo a buscar productos, comparar opciones o armar tu compra según tu presupuesto. ¿Qué estás buscando?";

    private const string Agradecimiento =
        "¡Con mucho gusto! Si necesitas buscar otro producto o comparar opciones, aquí sigo para ayudarte.";

    private const string Despedida =
        "¡Hasta pronto! Cuando necesites algo más para tu hogar, aquí estaré para ayudarte.";

    private static readonly HashSet<string> Saludos =
    [
        "hola",
        "hola buenas",
        "buenas",
        "buen dia",
        "buenos dias",
        "buenas tardes",
        "buenas noches",
        "hey",
        "que tal",
        "saludos",
    ];

    private static readonly HashSet<string> Agradecimientos =
    [
        "gracias",
        "muchas gracias",
        "mil gracias",
        "ok gracias",
        "listo gracias",
        "perfecto gracias",
        "genial gracias",
        "te agradezco",
    ];

    private static readonly HashSet<string> Despedidas =
    [
        "adios",
        "hasta luego",
        "nos vemos",
        "chao",
        "chau",
        "bye",
        "gracias adios",
        "muchas gracias adios",
    ];

    public static string? IntentarResponder(string texto)
    {
        if (texto.Length > LargoMaximo)
        {
            return null;
        }

        var normalizado = Normalizar(texto);
        if (Saludos.Contains(normalizado))
        {
            return Saludo;
        }

        if (Agradecimientos.Contains(normalizado))
        {
            return Agradecimiento;
        }

        if (Despedidas.Contains(normalizado))
        {
            return Despedida;
        }

        return null;
    }

    private static string Normalizar(string texto)
    {
        var descompuesto = texto.Normalize(NormalizationForm.FormD);
        var limpio = new StringBuilder(descompuesto.Length);
        var espacioPendiente = false;

        foreach (var caracter in descompuesto)
        {
            if (CharUnicodeInfo.GetUnicodeCategory(caracter) == UnicodeCategory.NonSpacingMark)
            {
                continue;
            }

            if (char.IsLetterOrDigit(caracter))
            {
                if (espacioPendiente && limpio.Length > 0)
                {
                    limpio.Append(' ');
                }

                limpio.Append(char.ToLowerInvariant(caracter));
                espacioPendiente = false;
            }
            else if (limpio.Length > 0)
            {
                espacioPendiente = true;
            }
        }

        return limpio.ToString();
    }
}
