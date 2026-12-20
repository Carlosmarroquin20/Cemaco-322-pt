using System.ComponentModel.DataAnnotations;
using System.Globalization;
using Cemaco.Domain;

namespace Cemaco.Tests;

public class ProductoTests
{
    internal static readonly DatosDeProducto Datos = new()
    {
        Nombre = "Sartén de hierro",
        Descripcion = "Sartén de 26 cm.\nNo usar en microondas.",
        Precio = 159.99m,
        Sku = "SAR-26",
        Inventario = 12,
        Categoria = Categoria.OllasYSartenes,
    };

    [Fact]
    public void Guarda_los_datos_sin_espacios_sobrantes_y_con_el_SKU_en_mayusculas()
    {
        var producto = new Producto(Datos with { Nombre = "  Sartén de hierro ", Sku = "sar-26" });

        Assert.Equal("Sartén de hierro", producto.Nombre);
        Assert.Equal("SAR-26", producto.Sku);
        Assert.Equal(159.99m, producto.Precio);
        Assert.Equal(12, producto.Inventario);
        Assert.Equal(Categoria.OllasYSartenes, producto.Categoria);
    }

    [Theory]
    [InlineData("0", "El precio debe estar entre Q0.01 y Q999,999.99.")]
    [InlineData("-5", "El precio debe estar entre Q0.01 y Q999,999.99.")]
    [InlineData("1000000", "El precio debe estar entre Q0.01 y Q999,999.99.")]
    [InlineData("10.005", "El precio acepta hasta dos decimales.")]
    public void Rechaza_un_precio_invalido(string precio, string mensaje) =>
        Rechaza(Datos with { Precio = decimal.Parse(precio, CultureInfo.InvariantCulture) }, mensaje);

    [Theory]
    [InlineData(-1)]
    [InlineData(1_000_001)]
    public void Rechaza_un_inventario_invalido(int inventario) =>
        Rechaza(Datos with { Inventario = inventario }, "El inventario debe estar entre 0 y 1,000,000.");

    [Theory]
    [InlineData("", "Escribe el SKU.")]
    [InlineData("SAR 26", "El SKU solo acepta letras, números y guiones.")]
    [InlineData("1234567890123456789012345678901", "El SKU acepta hasta 30 caracteres.")]
    public void Rechaza_un_SKU_invalido(string sku, string mensaje) => Rechaza(Datos with { Sku = sku }, mensaje);

    [Fact]
    public void Un_producto_siempre_tiene_SKU() => Rechaza(Datos with { Sku = null }, "Escribe el SKU.");

    [Theory]
    [InlineData("   ", "Escribe el nombre.")]
    [InlineData("Sartén\0", "El nombre tiene caracteres no válidos.")]
    [InlineData("Sartén\n", "El nombre tiene caracteres no válidos.")]
    public void Rechaza_un_nombre_invalido(string nombre, string mensaje) =>
        Rechaza(Datos with { Nombre = nombre }, mensaje);

    [Theory]
    [InlineData("", "Escribe la descripción.")]
    [InlineData("Sartén\0", "La descripción tiene caracteres no válidos.")]
    public void Rechaza_una_descripcion_invalida(string descripcion, string mensaje) =>
        Rechaza(Datos with { Descripcion = descripcion }, mensaje);

    [Fact]
    public void Rechaza_una_categoria_que_no_existe() =>
        Rechaza(Datos with { Categoria = (Categoria)99 }, "La categoría no es válida.");

    [Fact]
    public void Rechaza_textos_demasiado_largos()
    {
        Rechaza(Datos with { Nombre = new string('a', 151) }, "El nombre acepta hasta 150 caracteres.");
        Rechaza(Datos with { Descripcion = new string('a', 2001) }, "La descripción acepta hasta 2000 caracteres.");
    }

    [Theory]
    [InlineData(0, true)]
    [InlineData(5, true)]
    [InlineData(6, false)]
    public void Avisa_que_el_inventario_es_bajo_con_cinco_o_menos(int inventario, bool bajo) =>
        Assert.Equal(bajo, new Producto(Datos with { Inventario = inventario }).TieneInventarioBajo());

    [Fact]
    public void Una_actualizacion_invalida_no_cambia_el_producto()
    {
        var producto = new Producto(Datos);

        Assert.Throws<ValidationException>(() => producto.Actualizar(Datos with { Nombre = "Otro", Precio = 0 }));

        Assert.Equal("Sartén de hierro", producto.Nombre);
    }

    [Fact]
    public void El_orden_debe_incluir_cada_imagen_una_sola_vez()
    {
        var (a, b) = (Guid.NewGuid(), Guid.NewGuid());
        var producto = new Producto(Datos);
        producto.AgregarImagen(a);
        producto.AgregarImagen(b);

        foreach (var orden in (Guid[][])[[], [a], [a, a], [a, Guid.NewGuid()], [a, b, b]])
        {
            Assert.Throws<ValidationException>(() => producto.OrdenarImagenes(orden));
        }

        producto.OrdenarImagenes([b, a]);

        Assert.Equal([b, a], producto.Imagenes);
    }

    private static void Rechaza(DatosDeProducto datos, string mensaje) =>
        Assert.Equal(mensaje, Assert.Throws<ValidationException>(() => new Producto(datos)).Message);
}
