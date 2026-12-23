using System.Text.Json.Serialization;

namespace Cemaco.Domain;

/// <summary>Lo que alguien del personal hizo con un producto, una categoría o un usuario.</summary>
/// <param name="Responsable">Su correo.</param>
/// <param name="Accion">Qué hizo.</param>
/// <param name="Elemento">Con qué lo hizo.</param>
/// <param name="ElementoId">Puede ser de una categoría que ya no existe.</param>
/// <param name="Nombre">El que tenía en ese momento: después puede cambiar o eliminarse.</param>
/// <param name="Detalles">Qué cambió, ya escrito para una persona: "Precio: Q90.00 → Q80.00".</param>
public sealed record CambioDelPanel(
    string Responsable,
    AccionDelPanel Accion,
    ElementoDelPanel Elemento,
    Guid ElementoId,
    string Nombre,
    IReadOnlyList<string> Detalles)
{
    /// <summary>Lo asigna la base y siempre crece: también es el orden en que ocurrieron.</summary>
    public long Id { get; private init; }

    /// <summary>La pone la base al guardar.</summary>
    public DateTimeOffset Fecha { get; private init; }

    public static CambioDelPanel De(
        Producto producto, AccionDelPanel accion, string responsable, params IReadOnlyList<string> detalles) =>
        new(responsable, accion, ElementoDelPanel.Producto, producto.Id, producto.Nombre, detalles);

    public static CambioDelPanel De(
        Categoria categoria, AccionDelPanel accion, string responsable, params IReadOnlyList<string> detalles) =>
        new(responsable, accion, ElementoDelPanel.Categoria, categoria.Id, categoria.Nombre, detalles);
}

[JsonConverter(typeof(JsonStringEnumConverter<AccionDelPanel>))]
public enum AccionDelPanel
{
    Crear,
    Editar,
    Eliminar,
    Suspender,
    Reactivar,
}

[JsonConverter(typeof(JsonStringEnumConverter<ElementoDelPanel>))]
public enum ElementoDelPanel
{
    Producto,
    Categoria,
    Usuario,
}
