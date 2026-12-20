using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Cemaco.Application;
using Cemaco.Application.Carrito;
using Cemaco.Application.Productos;
using Cemaco.Domain;
using Cemaco.Infrastructure;
using Microsoft.Extensions.DependencyInjection;
using SkiaSharp;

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

    [Fact]
    public async Task Filtra_por_categoria()
    {
        var vajilla = await CrearProductoAsync(categoria: CategoriasIniciales.MesaYVajilla);
        var oculta = await CrearProductoAsync(inventario: 5, categoria: CategoriasIniciales.MesaYVajilla);
        var olla = await CrearProductoAsync(categoria: CategoriasIniciales.OllasYSartenes);

        var listados = (await ListarTodoAsync($"&categoria={CategoriasIniciales.MesaYVajilla}")).Select(producto => producto.Id).ToList();

        Assert.Contains(vajilla.Id, listados);
        Assert.DoesNotContain(oculta.Id, listados);
        Assert.DoesNotContain(olla.Id, listados);
    }

    [Theory]
    [InlineData("Jardin")]
    [InlineData("99")]
    public async Task Una_categoria_mal_escrita_responde_400(string categoria)
    {
        var respuesta = await api.CreateClient().GetAsync($"{Productos}?categoria={categoria}", Cancelacion);

        Assert.Equal(HttpStatusCode.BadRequest, respuesta.StatusCode);
    }

    [Fact]
    public async Task Busca_solo_entre_los_publicados_y_se_combina_con_la_categoria()
    {
        var nombre = $"Paella{Guid.NewGuid():N}";
        var visible = await CrearProductoAsync(nombre: nombre);
        await CrearProductoAsync(nombre: nombre, inventario: 5);
        await CrearProductoAsync(nombre: nombre, conImagen: false);
        await CrearProductoAsync(nombre: nombre, eliminado: true);

        var encontrados = await ListarTodoAsync($"&buscar={nombre}");
        var enSuCategoria = await ListarTodoAsync($"&buscar={nombre}&categoria={CategoriasIniciales.OllasYSartenes}");
        var enOtra = await ListarTodoAsync($"&buscar={nombre}&categoria={CategoriasIniciales.Utensilios}");

        Assert.Equal([visible.Id], encontrados.Select(producto => producto.Id));
        Assert.Equal([visible.Id], enSuCategoria.Select(producto => producto.Id));
        Assert.Empty(enOtra);
    }

    // La tienda no muestra el SKU: encontrarlo aquí permitiría adivinarlo letra por letra.
    [Fact]
    public async Task No_busca_por_SKU()
    {
        var producto = await CrearProductoAsync();

        Assert.Empty(await ListarTodoAsync($"&buscar={producto.Sku}"));
    }

    [Fact]
    public async Task Los_resultados_de_una_busqueda_tambien_van_por_paginas()
    {
        var nombre = $"Wok{Guid.NewGuid():N}";
        for (var i = 0; i < 21; i++)
        {
            await CrearProductoAsync(nombre: nombre);
        }

        var segunda = await api.CreateClient()
            .GetFromJsonAsync<Pagina<ProductoDeTienda>>($"{Productos}?pagina=2&buscar={nombre}", Cancelacion);

        Assert.Equal((21, 2), (segunda!.Total, segunda.Paginas));
        Assert.Single(segunda.Elementos);
        Assert.Equal(21, (await ListarTodoAsync($"&buscar={nombre}")).DistinctBy(producto => producto.Id).Count());
    }

    [Theory]
    [InlineData(100, HttpStatusCode.OK)]
    [InlineData(101, HttpStatusCode.BadRequest)]
    public async Task El_texto_de_la_busqueda_tiene_un_largo_maximo(int largo, HttpStatusCode esperado)
    {
        var respuesta = await api.CreateClient()
            .GetAsync($"{Productos}?buscar={new string('a', largo)}", Cancelacion);

        Assert.Equal(esperado, respuesta.StatusCode);
    }

    [Fact]
    public async Task El_detalle_muestra_el_producto_sin_datos_internos()
    {
        var producto = await CrearProductoAsync();

        var detalle = await api.CreateClient().GetFromJsonAsync<JsonElement>($"{Productos}/{producto.Id}", Cancelacion);

        Assert.Equal(
            ["id", "nombre", "descripcion", "precio", "categoria", "imagenes", "similares"],
            detalle.EnumerateObject().Select(campo => campo.Name));
        Assert.Equal(producto.Descripcion, detalle.GetProperty("descripcion").GetString());
        Assert.Equal(
            $$"""{"id":"{{CategoriasIniciales.OllasYSartenes}}","nombre":"Ollas y sartenes"}""",
            detalle.GetProperty("categoria").GetRawText());
        Assert.Equal(producto.Imagenes, detalle.GetProperty("imagenes").EnumerateArray().Select(id => id.GetGuid()));
    }

    [Theory]
    [InlineData(5, true, false)]
    [InlineData(6, false, false)]
    [InlineData(6, true, true)]
    public async Task El_detalle_de_un_producto_sin_publicar_responde_igual_que_uno_inexistente(
        int inventario, bool conImagen, bool eliminado)
    {
        var producto = await CrearProductoAsync(inventario, conImagen, eliminado);

        var sinPublicar = await api.CreateClient().GetAsync($"{Productos}/{producto.Id}", Cancelacion);
        var inexistente = await api.CreateClient().GetAsync($"{Productos}/{Guid.NewGuid()}", Cancelacion);

        Assert.Equal(HttpStatusCode.NotFound, sinPublicar.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, inexistente.StatusCode);
        Assert.Equal(await LeerSinTrazaAsync(inexistente), await LeerSinTrazaAsync(sinPublicar));
    }

    [Fact]
    public async Task Los_similares_son_los_cinco_de_la_misma_categoria_con_precio_mas_cercano()
    {
        // Es la única prueba que publica electrodomésticos, así que nada más aparece entre los similares.
        var electrodomesticos = CategoriasIniciales.Electrodomesticos;
        var producto = await CrearProductoAsync(categoria: electrodomesticos, precio: 500);
        await CrearProductoAsync(inventario: 5, categoria: electrodomesticos, precio: 500);
        await CrearProductoAsync(conImagen: false, categoria: electrodomesticos, precio: 500);
        await CrearProductoAsync(eliminado: true, categoria: electrodomesticos, precio: 500);
        await CrearProductoAsync(categoria: CategoriasIniciales.Utensilios, precio: 500);
        foreach (var precio in (decimal[])[100, 540, 490, 530, 480, 501])
        {
            await CrearProductoAsync(categoria: electrodomesticos, precio: precio);
        }

        var detalle = await api.CreateClient()
            .GetFromJsonAsync<DetalleDeTienda>($"{Productos}/{producto.Id}", Cancelacion);

        Assert.Equal([501, 490, 480, 530, 540], detalle!.Similares.Select(similar => similar.Precio));
    }

    [Theory]
    [InlineData("", 40)]
    [InlineData("?miniatura=true", 20)]
    public async Task Entrega_las_imagenes_de_un_producto_publicado(string consulta, int ancho)
    {
        var producto = await CrearProductoAsync();

        var respuesta = await VerImagenAsync(producto, consulta);

        Assert.Equal(HttpStatusCode.OK, respuesta.StatusCode);
        Assert.Equal("image/webp", respuesta.Content.Headers.ContentType?.MediaType);
        Assert.Equal(ancho, SKBitmap.DecodeBounds(await respuesta.Content.ReadAsByteArrayAsync(Cancelacion)).Width);
        Assert.Equal("public, max-age=3600", respuesta.Headers.CacheControl?.ToString());
    }

    [Theory]
    [InlineData(5, false, "")]
    [InlineData(5, false, "?miniatura=true")]
    [InlineData(6, true, "")]
    [InlineData(6, true, "?miniatura=true")]
    public async Task La_imagen_de_un_producto_sin_publicar_responde_igual_que_una_inexistente(
        int inventario, bool eliminado, string consulta)
    {
        var producto = await CrearProductoAsync(inventario, eliminado: eliminado);

        var sinPublicar = await VerImagenAsync(producto, consulta);
        var inexistente = await api.CreateClient()
            .GetAsync($"{Productos}/{Guid.NewGuid()}/imagenes/{Guid.NewGuid()}{consulta}", Cancelacion);

        Assert.Equal(HttpStatusCode.NotFound, sinPublicar.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, inexistente.StatusCode);
        Assert.Equal(await LeerSinTrazaAsync(inexistente), await LeerSinTrazaAsync(sinPublicar));
        Assert.Null(sinPublicar.Headers.CacheControl);
    }

    [Theory]
    [InlineData("")]
    [InlineData("?miniatura=true")]
    public async Task No_entrega_la_imagen_de_un_producto_sin_publicar_usando_otro_que_si_lo_esta(string consulta)
    {
        var (publicado, oculto) = (await CrearProductoAsync(), await CrearProductoAsync(inventario: 5));

        var respuesta = await api.CreateClient()
            .GetAsync($"{Productos}/{publicado.Id}/imagenes/{oculto.Imagenes[0]}{consulta}", Cancelacion);

        Assert.Equal(HttpStatusCode.NotFound, respuesta.StatusCode);
    }

    [Fact]
    public async Task Una_respuesta_que_renueva_la_sesion_del_personal_no_se_guarda_en_caches_compartidas()
    {
        var producto = await CrearProductoAsync();
        var cliente = api.CrearClienteDelPanel();
        await cliente.EntrarAsync(ApiConBase.CorreoAdministrador, ApiConBase.Contrasena);

        var respuesta = await cliente.GetAsync(Ruta(producto), Cancelacion);

        Assert.Equal(HttpStatusCode.OK, respuesta.StatusCode);
        Assert.True(respuesta.Headers.Contains("Set-Cookie"));
        Assert.True(respuesta.Headers.CacheControl?.NoStore);
        Assert.False(respuesta.Headers.CacheControl?.Public);
    }

    private static string Ruta(Producto producto) => $"{Productos}/{producto.Id}/imagenes/{producto.Imagenes[0]}";

    private Task<HttpResponseMessage> VerImagenAsync(Producto producto, string consulta) =>
        api.CreateClient().GetAsync(Ruta(producto) + consulta, Cancelacion);

    private static async Task<string> LeerSinTrazaAsync(HttpResponseMessage respuesta)
    {
        var cuerpo = await respuesta.Content.ReadFromJsonAsync<Dictionary<string, JsonElement>>(Cancelacion);
        cuerpo!.Remove("traceId");
        return JsonSerializer.Serialize(cuerpo);
    }

    private async Task<List<ProductoDeTienda>> ListarTodoAsync(string filtro = "")
    {
        var cliente = api.CreateClient();
        var todos = new List<ProductoDeTienda>();
        for (var numero = 1; ; numero++)
        {
            var pagina = await cliente.GetFromJsonAsync<Pagina<ProductoDeTienda>>($"{Productos}?pagina={numero}{filtro}", Cancelacion);
            todos.AddRange(pagina!.Elementos);
            if (pagina.Elementos.Count == 0)
            {
                Assert.Equal(pagina.Total, todos.Count);
                return todos;
            }
        }
    }

    [Fact]
    public async Task El_carrito_usa_el_precio_actual_sin_revelar_el_inventario()
    {
        var producto = await CrearProductoAsync(precio: 100.50m);

        var carrito = await RevisarCarritoAsync(new LineaDeCarrito(producto.Id, 3));

        var linea = Assert.Single(carrito.GetProperty("lineas").EnumerateArray());
        Assert.Equal(
            ["productoId", "nombre", "precio", "imagen", "cantidad", "subtotal"],
            linea.EnumerateObject().Select(campo => campo.Name));
        Assert.Equal(producto.Imagenes[0], linea.GetProperty("imagen").GetGuid());
        Assert.Equal(301.50m, linea.GetProperty("subtotal").GetDecimal());
        Assert.Equal(301.50m, carrito.GetProperty("total").GetDecimal());
    }

    [Fact]
    public async Task El_carrito_separa_lo_que_ya_no_se_vende_sin_dar_su_nombre()
    {
        var visible = await CrearProductoAsync(precio: 10m);
        var conCinco = await CrearProductoAsync(inventario: 5);
        var sinImagen = await CrearProductoAsync(conImagen: false);
        var eliminado = await CrearProductoAsync(eliminado: true);
        var inexistente = Guid.NewGuid();

        var carrito = await RevisarCarritoAsync(
            new(conCinco.Id, 1), new(visible.Id, 2), new(sinImagen.Id, 1), new(eliminado.Id, 1), new(inexistente, 1));

        Assert.Equal(
            [visible.Id],
            carrito.GetProperty("lineas").EnumerateArray().Select(linea => linea.GetProperty("productoId").GetGuid()));
        Assert.Equal(
            [conCinco.Id, sinImagen.Id, eliminado.Id, inexistente],
            carrito.GetProperty("noDisponibles").EnumerateArray().Select(id => id.GetGuid()));
        Assert.Equal(20m, carrito.GetProperty("total").GetDecimal());
    }

    [Fact]
    public async Task El_carrito_cuenta_una_sola_vez_un_producto_repetido()
    {
        var producto = await CrearProductoAsync(precio: 10m);

        var carrito = await RevisarCarritoAsync(new(producto.Id, 2), new(producto.Id, 5));

        Assert.Equal(2, Assert.Single(carrito.GetProperty("lineas").EnumerateArray()).GetProperty("cantidad").GetInt32());
        Assert.Equal(20m, carrito.GetProperty("total").GetDecimal());
    }

    [Theory]
    [InlineData(0, 1)]
    [InlineData(11, 1)]
    [InlineData(-1, 1)]
    [InlineData(1, 51)]
    public async Task El_carrito_rechaza_cantidades_fuera_de_los_limites(int cantidad, int lineas)
    {
        var respuesta = await api.CreateClient().PostAsJsonAsync(
            "/api/carrito",
            new { lineas = Enumerable.Range(0, lineas).Select(_ => new LineaDeCarrito(Guid.NewGuid(), cantidad)) },
            Cancelacion);

        Assert.Equal(HttpStatusCode.BadRequest, respuesta.StatusCode);
    }

    [Fact]
    public async Task El_carrito_acepta_el_maximo_y_tambien_vacio()
    {
        foreach (var lineas in new[] { 50, 0 })
        {
            var carrito = await RevisarCarritoAsync(
                [.. Enumerable.Range(0, lineas).Select(_ => new LineaDeCarrito(Guid.NewGuid(), CarritoService.CantidadMaxima))]);

            Assert.Equal(lineas, carrito.GetProperty("noDisponibles").GetArrayLength());
            Assert.Equal(0m, carrito.GetProperty("total").GetDecimal());
        }
    }

    [Fact]
    public async Task El_carrito_exige_la_lista()
    {
        var respuesta = await api.CreateClient().PostAsJsonAsync("/api/carrito", new { }, Cancelacion);

        Assert.Equal(HttpStatusCode.BadRequest, respuesta.StatusCode);
    }

    private async Task<JsonElement> RevisarCarritoAsync(params LineaDeCarrito[] lineas)
    {
        // Sin cookies ni token: el carrito es de visitantes sin cuenta.
        var respuesta = await api.CreateClient().PostAsJsonAsync("/api/carrito", new { lineas }, Cancelacion);
        Assert.Equal(HttpStatusCode.OK, respuesta.StatusCode);
        return await respuesta.Content.ReadFromJsonAsync<JsonElement>(Cancelacion);
    }

    private async Task<Producto> CrearProductoAsync(
        int inventario = 6,
        bool conImagen = true,
        bool eliminado = false,
        Guid? categoria = null,
        decimal precio = 159.99m,
        string? nombre = null)
    {
        var producto = new Producto(ProductoTests.Datos with
        {
            Sku = $"T-{Guid.NewGuid():N}"[..20],
            Inventario = inventario,
            CategoriaId = categoria ?? CategoriasIniciales.OllasYSartenes,
            Precio = precio,
            Nombre = nombre ?? ProductoTests.Datos.Nombre,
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
                .GuardarAsync(imagen, new(ImagenDePrueba.Crear(40), ImagenDePrueba.Crear(20)), Cancelacion);
        }

        var db = scope.ServiceProvider.GetRequiredService<CemacoDbContext>();
        db.Add(producto);
        await db.SaveChangesAsync(Cancelacion);
        return producto;
    }
}
