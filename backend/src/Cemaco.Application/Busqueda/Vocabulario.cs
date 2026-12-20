namespace Cemaco.Application.Busqueda;

/// <summary>Lo que el buscador sabe del idioma. Se amplía aquí cuando la tienda venda otras cosas.</summary>
internal static class Vocabulario
{
    /// <summary>No dicen qué producto se busca. Van sin tildes.</summary>
    public static readonly HashSet<string> Vacias =
    [
        "a", "al", "algo", "algun", "alguna", "buen", "buena", "bueno", "busco", "con", "cosa", "cosas", "de", "del",
        "el", "en", "hacer", "la", "las", "lo", "los", "mi", "mis", "necesito", "o", "para", "por", "que", "quiero",
        "un", "una", "unas", "uno", "unos", "y",
    ];

    /// <summary>Piden ordenar por precio.</summary>
    public static readonly HashSet<string> Baratas =
        [.. new[] { "barato", "barata", "economico", "economica" }.Select(Palabras.ObtenerSonido)];

    /// <summary>Para qué se usa algo y las palabras con que aparece en el catálogo.</summary>
    public static readonly Dictionary<string, string[]> Usos = new Dictionary<string, string[]>
    {
        ["cocinar"] = ["olla", "sarten", "bateria"],
        ["cocer"] = ["olla"],
        ["hervir"] = ["olla"],
        ["freir"] = ["sarten"],
        ["cortar"] = ["cuchillo", "tabla"],
        ["picar"] = ["cuchillo", "tabla"],
        ["licuar"] = ["licuadora"],
        ["batir"] = ["licuadora", "batidora"],
        ["tostar"] = ["tostadora"],
        ["desayuno"] = ["cafetera", "tostadora"],
        ["desayunar"] = ["cafetera", "tostadora"],
        ["comer"] = ["vajilla", "cubierto", "plato"],
        ["servir"] = ["vajilla", "plato", "cuchara"],
        ["beber"] = ["vaso", "taza"],
        ["tomar"] = ["vaso", "taza"],
    }.ToDictionary(
        uso => Palabras.ObtenerSonido(uso.Key),
        uso => uso.Value.Select(Palabras.ObtenerSonido).ToArray());
}
