using Cemaco.Domain;

namespace Cemaco.Application.Busqueda;

/// <summary>Encuentra productos aunque la persona escriba con errores o diga para qué los quiere.</summary>
public static class Buscador
{
    public const int TextoMaximo = 100;

    // Cada palabra se compara con todo el catálogo: sin un tope, una búsqueda podría ser muy lenta.
    private const int PalabrasMaximas = 10;

    /// <returns>Los que coinciden con todas las palabras, del más parecido al menos parecido.</returns>
    public static IReadOnlyList<Producto> Buscar(
        string texto, IEnumerable<Producto> productos, IReadOnlyDictionary<Guid, string> categorias)
    {
        // Una sola letra es el comienzo de demasiadas palabras. "zzz" también suena como una sola.
        var palabras = Palabras.Separar(texto)
            .Where(palabra => palabra.Length > 1)
            .Take(PalabrasMaximas)
            .ToList();
        var porPrecio = palabras.RemoveAll(Vocabulario.Baratas.Contains) > 0;
        if (palabras.Count == 0 && !porPrecio)
        {
            return [];
        }

        var encontrados = productos
            .Select(producto => new Candidato(
                producto,
                [.. Palabras.Separar(producto.Nombre)],
                [.. Palabras.Separar(categorias.GetValueOrDefault(producto.CategoriaId, ""))],
                [.. Palabras.Separar(producto.Descripcion)]))
            .ToList();

        foreach (var palabra in palabras)
        {
            var exactos = Puntuar(encontrados, candidato => candidato.PuntuarExacta(palabra));
            // Solo si nadie la tiene se supone que está mal escrita. Así "madera" no trae lo que dice "manera".
            encontrados = exactos.Count > 0
                ? exactos
                : Puntuar(encontrados, candidato => candidato.PuntuarParecida(palabra));
        }

        return
        [
            .. encontrados
                .OrderByDescending(candidato => candidato.Puntos)
                .ThenBy(candidato => porPrecio ? candidato.Producto.Precio : 0)
                .ThenBy(candidato => candidato.Producto.Nombre, StringComparer.Ordinal)
                .ThenBy(candidato => candidato.Producto.Id)
                .Select(candidato => candidato.Producto),
        ];
    }

    private static List<Candidato> Puntuar(List<Candidato> candidatos, Func<Candidato, int> puntuar) =>
    [
        .. candidatos
            .Select(candidato => (Candidato: candidato, Puntos: puntuar(candidato)))
            .Where(par => par.Puntos > 0)
            .Select(par => par.Candidato with { Puntos = par.Candidato.Puntos + par.Puntos }),
    ];

    /// <summary>Un producto con sus palabras según su sonido. Coincidir en el nombre vale más.</summary>
    private sealed record Candidato(
        Producto Producto, string[] Nombre, string[] Categoria, string[] Descripcion, int Puntos = 0)
    {
        public int PuntuarExacta(string palabra)
        {
            string[] buscadas = [palabra, .. Vocabulario.Usos.GetValueOrDefault(palabra, [])];
            // Basta con el comienzo: "caf" encuentra "cafetera" mientras se escribe.
            bool Coincide(string otra) => buscadas.Any(buscada => otra.StartsWith(buscada, StringComparison.Ordinal));

            return Nombre.Any(Coincide) ? 3 : Categoria.Any(Coincide) ? 2 : Descripcion.Any(Coincide) ? 1 : 0;
        }

        // La descripción no cuenta: tiene tantas palabras que casi siempre habría alguna parecida.
        public int PuntuarParecida(string palabra)
        {
            bool Coincide(string otra) => SonParecidas(palabra, otra);

            return Nombre.Any(Coincide) ? 3 : Categoria.Any(Coincide) ? 2 : 0;
        }
    }

    private static bool SonParecidas(string escrita, string otra)
    {
        // En una palabra corta, una sola letra ya la convierte en otra.
        var permitidas = escrita.Length switch { < 4 => 0, < 7 => 1, _ => 2 };
        return permitidas > 0
            && escrita[0] == otra[0]
            && Math.Abs(escrita.Length - otra.Length) <= permitidas
            && Palabras.ContarDiferencias(escrita, otra) <= permitidas;
    }
}
