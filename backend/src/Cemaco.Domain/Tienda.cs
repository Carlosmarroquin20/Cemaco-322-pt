namespace Cemaco.Domain;

/// <summary>Tiendas donde se puede recoger un pedido. En el código porque casi nunca cambian y nadie las edita.</summary>
public sealed record Tienda(string Nombre, string Direccion)
{
    public static IReadOnlyList<Tienda> Todas { get; } =
    [
        new("Cayalá", "Boulevard Austriaco 16-25, zona 16, Guatemala"),
        new("Peri-Roosevelt", "Calzada Roosevelt 25-50, zona 7, Guatemala"),
        new("Plaza Cemaco", "Boulevard Los Próceres 4-96, zona 10, Guatemala"),
        new("Pradera Concepción", "Km 15.5 carretera a El Salvador, Guatemala"),
        new("Quetzaltenango Américas", "9a calle 0-20, zona 9, Quetzaltenango"),
        new("Zona 4", "7a avenida 2-34, zona 4, Guatemala"),
    ];
}
