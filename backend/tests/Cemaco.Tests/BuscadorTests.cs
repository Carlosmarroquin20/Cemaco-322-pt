using System.Text.Json;
using Cemaco.Application.Busqueda;
using Cemaco.Domain;

namespace Cemaco.Tests;

/// <summary>Con los productos de ejemplo, para comprobar búsquedas reales.</summary>
public class BuscadorTests
{
    private static readonly Dictionary<string, Guid> _categorias = new()
    {
        ["Ollas y sartenes"] = CategoriasIniciales.OllasYSartenes,
        ["Electrodomésticos"] = CategoriasIniciales.Electrodomesticos,
        ["Mesa y vajilla"] = CategoriasIniciales.MesaYVajilla,
        ["Utensilios"] = CategoriasIniciales.Utensilios,
    };

    private static readonly List<Producto> _productos = LeerEjemplos();

    [Theory]
    [InlineData("olla")]
    [InlineData("OLLAS")]
    [InlineData("oya")]
    [InlineData("hollas")]
    public void Encuentra_la_olla_aunque_este_mal_escrita(string texto) =>
        Assert.Equal("Olla de presión de aluminio", Buscar(texto)[0]);

    [Theory]
    [InlineData("sarten", "Sartén antiadherente")]
    [InlineData("zarten", "Sartén antiadherente")]
    [InlineData("licuadra", "Licuadora")]
    [InlineData("likuadora", "Licuadora")]
    [InlineData("cafetra", "Cafetera")]
    [InlineData("bajiya", "Vajilla blanca")]
    [InlineData("cuchiyos", "Juego de cuchillos")]
    [InlineData("baso de bidrio", "Juego de vasos de vidrio")]
    // La tilde como un carácter aparte, como la envían algunos teclados.
    [InlineData("licuado\u0301ra", "Licuadora")]
    public void Perdona_errores_de_escritura(string texto, string esperado) =>
        Assert.Equal(esperado, Buscar(texto)[0]);

    [Theory]
    [InlineData("caf", "Cafetera")]
    [InlineData("olla d", "Olla de presión de aluminio")]
    [InlineData("juego de cuch", "Juego de cuchillos")]
    public void Encuentra_desde_las_primeras_letras(string texto, string esperado) =>
        Assert.Equal(esperado, Buscar(texto)[0]);

    [Fact]
    public void Barata_ordena_por_precio_sin_perder_lo_que_se_busca()
    {
        Assert.Equal(["Olla de presión de aluminio", "Sartén antiadherente", "Batería de cocina de acero"],
            Buscar("oya varata"));
        Assert.Equal(_productos.OrderBy(producto => producto.Precio).Select(producto => producto.Nombre),
            Buscar("cosas baratas"));
    }

    [Theory]
    [InlineData("para cocinar", "Batería de cocina de acero", "Olla de presión de aluminio", "Sartén antiadherente")]
    [InlineData("algo para cosinar", "Batería de cocina de acero", "Olla de presión de aluminio", "Sartén antiadherente")]
    [InlineData("para cortar", "Juego de cuchillos", "Tabla de picar de madera")]
    [InlineData("quiero algo para el desayuno", "Cafetera", "Tostadora")]
    public void Entiende_para_que_se_quiere(string texto, params string[] primeros) =>
        Assert.Equal(primeros, Buscar(texto).Take(primeros.Length));

    [Fact]
    public void Deben_coincidir_todas_las_palabras() =>
        Assert.Equal(["Juego de utensilios de madera", "Juego de cuchillos"], Buscar("juego madera"));

    [Theory]
    [InlineData("silla")]
    [InlineData("perro")]
    [InlineData("tv")]
    [InlineData("olla perro")]
    [InlineData("para")]
    [InlineData("zzz")]
    [InlineData("%")]
    [InlineData("🍳")]
    public void No_inventa_resultados(string texto) => Assert.Empty(Buscar(texto));

    private static List<string> Buscar(string texto) =>
    [
        .. Buscador.Buscar(texto, _productos, _categorias.ToDictionary(par => par.Value, par => par.Key))
            .Select(producto => producto.Nombre),
    ];

    private static List<Producto> LeerEjemplos()
    {
        var json = File.ReadAllText(Path.Combine(Repositorio.Raiz, "ejemplos", "productos.json"));
        return
        [
            .. JsonDocument.Parse(json).RootElement.EnumerateArray().Select(ejemplo => new Producto(new()
            {
                Nombre = ejemplo.GetProperty("nombre").GetString()!,
                Descripcion = ejemplo.GetProperty("descripcion").GetString()!,
                Precio = ejemplo.GetProperty("precio").GetDecimal(),
                Sku = ejemplo.GetProperty("sku").GetString()!,
                Inventario = ejemplo.GetProperty("inventario").GetInt32(),
                CategoriaId = _categorias[ejemplo.GetProperty("categoria").GetString()!],
            })),
        ];
    }
}
