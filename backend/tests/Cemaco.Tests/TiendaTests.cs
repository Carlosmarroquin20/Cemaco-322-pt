using System.Net.Http.Json;
using System.Text.Json;
using Cemaco.Application;
using Cemaco.Application.Productos;
using Cemaco.Domain;
using Cemaco.Infrastructure;
using Microsoft.Extensions.DependencyInjection;

namespace Cemaco.Tests;

/// <summary>Lo que puede ver cualquier persona, sin sesión.</summary>
[Collection<ColeccionConBase>]
public class TiendaTests(ApiConBase api)
{
    private const string Productos = "/api/productos";

    private static CancellationToken Cancelacion => TestContext.Current.CancellationToken;

    [Fact]
    public async Task Solo_lista_los_productos_publicados()
    {
        var visible = await CrearProductoAsync();
        var conCinco = await CrearProductoAsync(inventario: 5);
        var sinImagen = await CrearProductoAsync(conImagen: false);
        var eliminado = await CrearProductoAsync(eliminado: true);

        var listados = (await ListarTodoAsync()).Select(producto => producto.Id).ToList();

        Assert.Contains(visible.Id, listados);
        Assert.DoesNotContain(conCinco.Id, listados);
        Assert.DoesNotContain(sinImagen.Id, listados);
        Assert.DoesNotContain(eliminado.Id, listados);
    }

    [Fact]
    public async Task No_revela_el_inventario_ni_otros_datos_internos()
    {
        await CrearProductoAsync();

        var pagina = await api.CreateClient().GetFromJsonAsync<JsonElement>(Productos, Cancelacion);
        var campos = pagina.GetProperty("elementos")[0].EnumerateObject().Select(campo => campo.Name);

        Assert.Equal(["id", "nombre", "precio", "imagen"], campos);
    }

    [Fact]
    public async Task Muestra_la_primera_imagen_como_principal()
    {
        var producto = await CrearProductoAsync();

        var listado = (await ListarTodoAsync()).Single(elemento => elemento.Id == producto.Id);

        Assert.Equal(producto.Imagenes[0], listado.Imagen);
    }

    private async Task<List<ProductoDeTienda>> ListarTodoAsync()
    {
        var cliente = api.CreateClient();
        var todos = new List<ProductoDeTienda>();
        for (var numero = 1; ; numero++)
        {
            var pagina = await cliente.GetFromJsonAsync<Pagina<ProductoDeTienda>>($"{Productos}?pagina={numero}", Cancelacion);
            todos.AddRange(pagina!.Elementos);
            if (pagina.Elementos.Count == 0)
            {
                Assert.Equal(pagina.Total, todos.Count);
                return todos;
            }
        }
    }

    private async Task<Producto> CrearProductoAsync(int inventario = 6, bool conImagen = true, bool eliminado = false)
    {
        var producto = new Producto(ProductoTests.Datos with
        {
            Sku = $"T-{Guid.NewGuid():N}"[..20],
            Inventario = inventario,
        });
        if (conImagen)
        {
            producto.AgregarImagen(Guid.NewGuid());
            producto.AgregarImagen(Guid.NewGuid());
        }

        if (eliminado)
        {
            producto.Eliminar();
        }

        using var scope = api.Services.CreateScope();
        foreach (var imagen in producto.Imagenes)
        {
            await scope.ServiceProvider.GetRequiredService<IImagenStorage>()
                .GuardarAsync(imagen, ImagenDePrueba.Crear(), Cancelacion);
        }

        var db = scope.ServiceProvider.GetRequiredService<CemacoDbContext>();
        db.Add(producto);
        await db.SaveChangesAsync(Cancelacion);
        return producto;
    }
}
