using System.Text.Json.Serialization;

namespace Cemaco.Domain;

/// <summary>Son fijas: nadie necesita administrarlas. Viajan y se guardan como texto, no como número.</summary>
[JsonConverter(typeof(JsonStringEnumConverter<Categoria>))]
public enum Categoria
{
    OllasYSartenes,
    Electrodomesticos,
    MesaYVajilla,
    Utensilios,
}
