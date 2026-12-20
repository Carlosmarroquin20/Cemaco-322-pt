using System.Globalization;
using System.Text;
using System.Text.RegularExpressions;

namespace Cemaco.Application.Busqueda;

/// <summary>Reduce cada palabra a cómo suena, porque casi todos los errores en español conservan el sonido.</summary>
internal static partial class Palabras
{
    /// <summary>Las palabras de un texto según su sonido, sin las que no ayudan a buscar.</summary>
    public static IEnumerable<string> Separar(string texto) =>
        QuitarTildes(texto)
            .Split(' ', StringSplitOptions.RemoveEmptyEntries)
            .Where(palabra => !Vocabulario.Vacias.Contains(palabra))
            .Select(ObtenerSonido);

    /// <summary>"olla", "oya" y "hollas" dan el mismo resultado. Espera minúsculas sin tildes.</summary>
    public static string ObtenerSonido(string palabra)
    {
        // La mayúscula reserva el sonido de "ch", para que los cambios de "c" y "h" no lo alteren.
        var sonido = palabra.Replace("ch", "C").Replace("ll", "y").Replace("qu", "k")
            .Replace("h", "").Replace('v', 'b').Replace('z', 's');
        sonido = CeSuave().Replace(sonido, "s").Replace('c', 'k');
        sonido = GeSuave().Replace(sonido, "j");
        sonido = LetraRepetida().Replace(sonido, "$1");

        // Quita el plural: "sartenes" y "sartén". La "e" se va siempre, para que "corte" y "cortes" coincidan.
        sonido = sonido.Length > 3 ? sonido.TrimEnd('s') : sonido;
        return sonido.Length > 3 ? sonido.TrimEnd('e') : sonido;
    }

    /// <summary>Cuántas letras hay que cambiar, agregar o quitar para pasar de una palabra a la otra.</summary>
    public static int ContarDiferencias(string una, string otra)
    {
        var fila = Enumerable.Range(0, otra.Length + 1).ToArray();
        for (var i = 1; i <= una.Length; i++)
        {
            var diagonal = fila[0];
            fila[0] = i;
            for (var j = 1; j <= otra.Length; j++)
            {
                var cambiar = diagonal + (una[i - 1] == otra[j - 1] ? 0 : 1);
                diagonal = fila[j];
                fila[j] = Math.Min(cambiar, Math.Min(fila[j], fila[j - 1]) + 1);
            }
        }

        return fila[^1];
    }

    // string.Normalize no sirve aquí: la imagen de Docker no incluye las reglas de cada idioma.
    private static string QuitarTildes(string texto)
    {
        var resultado = new StringBuilder(texto.Length);
        foreach (var letra in texto.ToLowerInvariant())
        {
            // Algunos teclados envían la tilde como un carácter aparte.
            if (char.GetUnicodeCategory(letra) != UnicodeCategory.NonSpacingMark)
            {
                resultado.Append(letra switch
                {
                    'á' => 'a',
                    'é' => 'e',
                    'í' => 'i',
                    'ó' => 'o',
                    'ú' or 'ü' => 'u',
                    'ñ' => 'n',
                    _ when char.IsLetterOrDigit(letra) => letra,
                    _ => ' ',
                });
            }
        }

        return resultado.ToString();
    }

    [GeneratedRegex("c(?=[ei])")]
    private static partial Regex CeSuave();

    [GeneratedRegex("g(?=[ei])")]
    private static partial Regex GeSuave();

    [GeneratedRegex(@"(.)\1+")]
    private static partial Regex LetraRepetida();
}
