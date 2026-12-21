using Cemaco.Application.Productos;
using Cemaco.Domain;
using Cemaco.Infrastructure;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Npgsql;

namespace Cemaco.Tests;

/// <summary>Lo que solo puede garantizar la base de datos.</summary>
[Collection<ColeccionConBase>]
public sealed class ProductosEnBaseTests(ApiConBase api) : IDisposable
{
    private readonly List<IServiceScope> _scopes = [];

    private static CancellationToken Cancelacion => TestContext.Current.CancellationToken;

    public void Dispose() => _scopes.ForEach(scope => scope.Dispose());

    [Fact]
    public async Task Dos_productos_no_pueden_tener_el_mismo_SKU_ni_con_otras_mayusculas()
    {
        var sku = CrearSku();
        await GuardarAsync(sku);

        var error = await Assert.ThrowsAsync<DbUpdateException>(() => GuardarAsync(sku.ToLowerInvariant()));

        Assert.Equal(PostgresErrorCodes.UniqueViolation, Assert.IsType<PostgresException>(error.InnerException).SqlState);
    }

    [Fact]
    public async Task Un_producto_eliminado_desaparece_pero_se_conserva_y_libera_su_SKU()
    {
        var sku = CrearSku();
        var id = await GuardarAsync(sku);

        var db = AbrirBase();
        (await db.Productos.SingleAsync(producto => producto.Id == id, Cancelacion)).Eliminar();
        await db.SaveChangesAsync(Cancelacion);
        await GuardarAsync(sku);

        Assert.False(await AbrirBase().Productos.AnyAsync(producto => producto.Id == id, Cancelacion));
        Assert.True(await AbrirBase().Productos.IgnoreQueryFilters().AnyAsync(producto => producto.Id == id, Cancelacion));
    }

    [Theory]
    [InlineData(5, true, false)]
    [InlineData(6, true, true)]
    [InlineData(6, false, false)]
    public async Task Solo_es_visible_en_la_tienda_con_inventario_mayor_a_cinco_y_una_imagen(
        int inventario, bool conImagen, bool visible)
    {
        var id = await GuardarAsync(CrearSku(), inventario, conImagen ? 1 : 0);

        var encontrado = await AbrirBase().Productos.Where(Producto.VisibleEnTienda)
            .AnyAsync(producto => producto.Id == id, Cancelacion);

        Assert.Equal(visible, encontrado);
    }

    [Theory]
    [InlineData(5, true, false, false)]
    [InlineData(6, true, false, true)]
    [InlineData(6, false, false, false)]
    [InlineData(6, true, true, false)]
    public async Task BuscarVisible_filtra_en_la_base_por_inventario_imagen_y_eliminado(
        int inventario, bool conImagen, bool eliminado, bool esperado)
    {
        var id = await GuardarAsync(CrearSku(), inventario, conImagen ? 1 : 0);
        if (eliminado)
        {
            var db = AbrirBase();
            (await db.Productos.SingleAsync(producto => producto.Id == id, Cancelacion)).Eliminar();
            await db.SaveChangesAsync(Cancelacion);
        }

        using var scope = api.Services.CreateScope();
        var productos = scope.ServiceProvider.GetRequiredService<IProductoRepository>();
        var encontrado = await productos.BuscarVisibleAsync(id, Cancelacion);

        Assert.Equal(esperado, encontrado is not null);
    }

    [Fact]
    public async Task Existe_el_indice_parcial_de_productos_visibles_y_conserva_el_de_categoria()
    {
        var definiciones = await AbrirBase().Database
            .SqlQuery<string>(
                $"""SELECT indexdef AS "Value" FROM pg_indexes WHERE tablename = 'Productos' AND indexname IN ('IX_Productos_Visibles', 'IX_Productos_CategoriaId') ORDER BY indexname""")
            .ToListAsync(Cancelacion);

        Assert.Equal(2, definiciones.Count);
        Assert.Contains("IX_Productos_CategoriaId", definiciones[0]);
        Assert.Contains("IX_Productos_Visibles", definiciones[1]);
        Assert.Contains("\"Inventario\" > 5", definiciones[1]);
        Assert.Contains("cardinality(\"Imagenes\") > 0", definiciones[1]);
    }

    [Fact]
    public async Task Detecta_si_dos_personas_editan_el_mismo_producto()
    {
        var id = await GuardarAsync(CrearSku());
        var (primera, segunda) = (AbrirBase(), AbrirBase());
        var deLaPrimera = await primera.Productos.SingleAsync(producto => producto.Id == id, Cancelacion);
        var deLaSegunda = await segunda.Productos.SingleAsync(producto => producto.Id == id, Cancelacion);

        deLaPrimera.Actualizar(ProductoTests.Datos with { Sku = deLaPrimera.Sku, Inventario = 20 });
        deLaSegunda.Actualizar(ProductoTests.Datos with { Sku = deLaSegunda.Sku, Inventario = 30 });
        await primera.SaveChangesAsync(Cancelacion);

        await Assert.ThrowsAsync<DbUpdateConcurrencyException>(() => segunda.SaveChangesAsync(Cancelacion));
    }

    [Theory]
    [InlineData("UPDATE \"Productos\" SET \"Inventario\" = -1 WHERE \"Id\" = {0}")]
    [InlineData("UPDATE \"Productos\" SET \"Precio\" = 0 WHERE \"Id\" = {0}")]
    [InlineData("UPDATE \"Productos\" SET \"Imagenes\" = array_fill(\"Id\", ARRAY[7]) WHERE \"Id\" = {0}")]
    public async Task La_base_rechaza_valores_imposibles_aunque_no_pasen_por_el_producto(string sql)
    {
        var id = await GuardarAsync(CrearSku());

        var error = await Assert.ThrowsAsync<PostgresException>(
            () => AbrirBase().Database.ExecuteSqlRawAsync(sql, [id], Cancelacion));

        Assert.Equal(PostgresErrorCodes.CheckViolation, error.SqlState);
    }

    private static string CrearSku() => $"P-{Guid.NewGuid():N}"[..20].ToUpperInvariant();

    private async Task<Guid> GuardarAsync(string sku, int inventario = 10, int imagenes = 0)
    {
        var producto = new Producto(ProductoTests.Datos with { Sku = sku, Inventario = inventario });
        for (var i = 0; i < imagenes; i++)
        {
            producto.AgregarImagen(Guid.NewGuid());
        }

        var db = AbrirBase();
        db.Add(producto);
        await db.SaveChangesAsync(Cancelacion);
        return producto.Id;
    }

    // Cada llamada usa otro contexto, como si fuera otra petición.
    private CemacoDbContext AbrirBase()
    {
        var scope = api.Services.CreateScope();
        _scopes.Add(scope);
        return scope.ServiceProvider.GetRequiredService<CemacoDbContext>();
    }
}
