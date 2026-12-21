using System.Globalization;
using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using Cemaco.Application;
using Cemaco.Application.Productos;
using Cemaco.Domain;
using Cemaco.Infrastructure;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.DependencyInjection;

namespace Cemaco.Tests;

[Collection<ColeccionConBase>]
public class ProductosDelPanelTests(ApiConBase api)
{
    private const string Productos = "/api/panel/productos";

    private static CancellationToken Cancelacion => TestContext.Current.CancellationToken;

    [Fact]
    public async Task Un_colaborador_crea_consulta_y_actualiza_un_producto()
    {
        var cliente = await EntrarComoAsync(ApiConBase.CorreoColaborador);
        var datos = CrearDatos();

        var creacion = await cliente.EnviarConTokenAsync(HttpMethod.Post, Productos, datos);
        var creado = await LeerAsync(creacion);
        var actualizacion = await cliente.EnviarConTokenAsync(
            HttpMethod.Put, Ruta(creado), datos with { Nombre = "Sartén grande", Inventario = 5, CategoriaId = CategoriasIniciales.Utensilios });
        var actualizado = await LeerAsync(actualizacion);

        Assert.Equal(HttpStatusCode.Created, creacion.StatusCode);
        Assert.Equal($"{Productos}/{creado.Id}", creacion.Headers.Location?.OriginalString);
        Assert.Equal(12, creado.Inventario);
        Assert.Equal(HttpStatusCode.OK, actualizacion.StatusCode);
        Assert.Equal(("Sartén grande", 5), (actualizado.Nombre, actualizado.Inventario));
        Assert.Equal((CategoriasIniciales.OllasYSartenes, CategoriasIniciales.Utensilios), (creado.CategoriaId, actualizado.CategoriaId));
        Assert.False(creado.InventarioBajo);
        Assert.True(actualizado.InventarioBajo);
        Assert.Equivalent(
            actualizado,
            await cliente.GetFromJsonAsync<ProductoDelPanel>($"{Productos}/{creado.Id}", Cancelacion),
            strict: true);
    }

    [Fact]
    public async Task Solo_el_administrador_elimina()
    {
        var colaborador = await EntrarComoAsync(ApiConBase.CorreoColaborador);
        var administrador = await EntrarComoAsync(ApiConBase.CorreoAdministrador);
        var ruta = $"{Productos}/{(await CrearAsync(colaborador, CrearDatos())).Id}";

        var delColaborador = await colaborador.EnviarConTokenAsync(HttpMethod.Delete, ruta);
        var sigueAhi = await colaborador.GetAsync(ruta, Cancelacion);
        var delAdministrador = await administrador.EnviarConTokenAsync(HttpMethod.Delete, ruta);

        Assert.Equal(HttpStatusCode.Forbidden, delColaborador.StatusCode);
        Assert.Equal("application/problem+json", delColaborador.Content.Headers.ContentType?.MediaType);
        Assert.Equal(HttpStatusCode.OK, sigueAhi.StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, delAdministrador.StatusCode);
    }

    [Fact]
    public async Task El_colaborador_recibe_403_antes_de_buscar_un_producto_inexistente()
    {
        var colaborador = await EntrarComoAsync(ApiConBase.CorreoColaborador);

        var respuesta = await colaborador.EnviarConTokenAsync(HttpMethod.Delete, $"{Productos}/{Guid.NewGuid()}");

        Assert.Equal(HttpStatusCode.Forbidden, respuesta.StatusCode);
    }

    [Fact]
    public async Task Un_producto_eliminado_ya_no_se_consulta_edita_ni_elimina()
    {
        var cliente = await EntrarComoAsync(ApiConBase.CorreoAdministrador);
        var datos = CrearDatos();
        var producto = await CrearAsync(cliente, datos);
        await cliente.EnviarConTokenAsync(HttpMethod.Delete, $"{Productos}/{producto.Id}");

        var respuestas = new[]
        {
            await cliente.GetAsync($"{Productos}/{producto.Id}", Cancelacion),
            await cliente.EnviarConTokenAsync(HttpMethod.Put, Ruta(producto), datos),
            await cliente.EnviarConTokenAsync(HttpMethod.Delete, $"{Productos}/{producto.Id}"),
        };

        Assert.All(respuestas, respuesta => Assert.Equal(HttpStatusCode.NotFound, respuesta.StatusCode));
    }

    [Fact]
    public async Task Sin_token_CSRF_no_se_modifica_nada()
    {
        var cliente = await EntrarComoAsync(ApiConBase.CorreoAdministrador);
        var producto = await CrearAsync(cliente, CrearDatos());

        var respuestas = new[]
        {
            await cliente.PostAsJsonAsync(Productos, CrearDatos(), Cancelacion),
            await cliente.PutAsJsonAsync(Ruta(producto), CrearDatos(), Cancelacion),
            await cliente.DeleteAsync($"{Productos}/{producto.Id}", Cancelacion),
        };

        Assert.All(respuestas, respuesta => Assert.Equal(HttpStatusCode.BadRequest, respuesta.StatusCode));
        Assert.Equivalent(
            producto,
            await cliente.GetFromJsonAsync<ProductoDelPanel>($"{Productos}/{producto.Id}", Cancelacion),
            strict: true);
    }

    [Fact]
    public async Task Si_dos_peticiones_simultaneas_usan_el_mismo_SKU_solo_una_lo_consigue()
    {
        var cliente = await EntrarComoAsync(ApiConBase.CorreoColaborador);
        var datos = CrearDatos();

        var respuestas = await Task.WhenAll(Enumerable.Range(0, 5)
            .Select(_ => cliente.EnviarConTokenAsync(HttpMethod.Post, Productos, datos)));
        var rechazos = respuestas.Where(respuesta => respuesta.StatusCode != HttpStatusCode.Created).ToList();

        Assert.Equal(4, rechazos.Count);
        foreach (var rechazo in rechazos)
        {
            await EsConflictoAsync(rechazo, "Ya existe un producto con ese SKU.");
        }
    }

    [Fact]
    public async Task Quien_edita_una_version_vieja_recibe_un_aviso_y_no_borra_el_cambio_de_otro()
    {
        var cliente = await EntrarComoAsync(ApiConBase.CorreoColaborador);
        var datos = CrearDatos();
        var alAbrir = await CrearAsync(cliente, datos);
        await cliente.EnviarConTokenAsync(HttpMethod.Put, Ruta(alAbrir), datos with { Inventario = 20 });

        var segunda = await cliente.EnviarConTokenAsync(HttpMethod.Put, Ruta(alAbrir), datos with { Inventario = 30 });
        var final = await cliente.GetFromJsonAsync<ProductoDelPanel>($"{Productos}/{alAbrir.Id}", Cancelacion);

        await EsConflictoAsync(segunda, "Otra persona modificó este producto. Vuelve a cargarlo antes de guardar.");
        Assert.Equal(20, final!.Inventario);
    }

    [Fact]
    public async Task Si_dos_personas_guardan_a_la_vez_solo_una_lo_consigue()
    {
        var cliente = await EntrarComoAsync(ApiConBase.CorreoColaborador);
        var datos = CrearDatos();
        var producto = await CrearAsync(cliente, datos);

        var respuestas = await Task.WhenAll(Enumerable.Range(20, 10).Select(inventario =>
            cliente.EnviarConTokenAsync(HttpMethod.Put, Ruta(producto), datos with { Inventario = inventario })));

        Assert.Single(respuestas, respuesta => respuesta.StatusCode == HttpStatusCode.OK);
        Assert.Equal(9, respuestas.Count(respuesta => respuesta.StatusCode == HttpStatusCode.Conflict));
    }

    [Fact]
    public async Task Dice_que_campos_estan_mal_al_crear_y_al_actualizar()
    {
        var cliente = await EntrarComoAsync(ApiConBase.CorreoColaborador);
        var producto = await CrearAsync(cliente, CrearDatos());
        var malos = new { nombre = " ", descripcion = (string?)null, precio = 0, sku = "con espacio", inventario = -1, categoriaId = Guid.NewGuid() };

        foreach (var (metodo, ruta) in new[] { (HttpMethod.Post, Productos), (HttpMethod.Put, Ruta(producto)) })
        {
            var respuesta = await cliente.EnviarConTokenAsync(metodo, ruta, malos);
            var cuerpo = await respuesta.Content.ReadFromJsonAsync<HttpValidationProblemDetails>(Cancelacion);

            Assert.Equal(HttpStatusCode.BadRequest, respuesta.StatusCode);
            Assert.Equal(
                ["descripcion", "inventario", "nombre", "precio", "sku"],
                cuerpo!.Errors.Keys.Order(StringComparer.Ordinal));
        }
    }

    [Fact]
    public async Task Genera_un_SKU_distinto_para_cada_producto_aunque_se_creen_a_la_vez()
    {
        var cliente = await EntrarComoAsync(ApiConBase.CorreoColaborador);
        var datos = CrearDatos() with { Sku = null };

        var creados = await Task.WhenAll(Enumerable.Range(0, 10).Select(_ => CrearAsync(cliente, datos)));

        Assert.All(creados, producto => Assert.Matches("^CEM-[0-9]{6}$", producto.Sku));
        Assert.Equal(10, creados.Select(producto => producto.Sku).Distinct().Count());
    }

    [Fact]
    public async Task Si_alguien_ya_escribio_el_SKU_que_tocaba_genera_el_siguiente()
    {
        var cliente = await EntrarComoAsync(ApiConBase.CorreoColaborador);
        var datos = CrearDatos() with { Sku = null };
        var numero = int.Parse((await CrearAsync(cliente, datos)).Sku[4..], CultureInfo.InvariantCulture);
        await CrearAsync(cliente, datos with { Sku = $"CEM-{numero + 1:D6}" });

        var generado = await CrearAsync(cliente, datos);

        Assert.Equal($"CEM-{numero + 2:D6}", generado.Sku);
    }

    [Fact]
    public async Task Al_editar_puede_reemplazar_el_SKU_por_uno_generado()
    {
        var cliente = await EntrarComoAsync(ApiConBase.CorreoColaborador);
        var datos = CrearDatos();
        var producto = await CrearAsync(cliente, datos);

        var editado = await LeerAsync(
            await cliente.EnviarConTokenAsync(HttpMethod.Put, Ruta(producto), datos with { Sku = null }));

        Assert.Matches("^CEM-[0-9]{6}$", editado.Sku);
    }

    [Fact]
    public async Task Olvidar_el_SKU_no_genera_uno()
    {
        var cliente = await EntrarComoAsync(ApiConBase.CorreoColaborador);

        var respuesta = await cliente.EnviarConTokenAsync(HttpMethod.Post, Productos, CrearJson(
            """{"nombre":"A","descripcion":"A","precio":1,"inventario":1,"categoriaId":"01a29000-0000-7000-8000-000000000004"}"""));

        Assert.Equal(HttpStatusCode.BadRequest, respuesta.StatusCode);
    }

    [Fact]
    public async Task Rechaza_un_precio_con_mas_de_dos_decimales()
    {
        var cliente = await EntrarComoAsync(ApiConBase.CorreoColaborador);

        var respuesta = await cliente.EnviarConTokenAsync(HttpMethod.Post, Productos, CrearDatos() with { Precio = 10.005m });
        var cuerpo = await respuesta.Content.ReadFromJsonAsync<HttpValidationProblemDetails>(Cancelacion);

        Assert.Equal(HttpStatusCode.BadRequest, respuesta.StatusCode);
        Assert.Equal(["El precio acepta hasta dos decimales."], cuerpo!.Errors["precio"]);
    }

    [Theory]
    [InlineData("{")]
    [InlineData("{}")]
    [InlineData("null")]
    // Medio emoji: es JSON bien formado, pero no es un texto que se pueda guardar.
    [InlineData("""{"nombre":"\ud83c","descripcion":"A","precio":1,"sku":"A","inventario":1,"categoriaId":"01a29000-0000-7000-8000-000000000004"}""")]
    public async Task Un_cuerpo_que_no_es_un_producto_responde_400(string json)
    {
        var cliente = await EntrarComoAsync(ApiConBase.CorreoColaborador);

        var respuesta = await cliente.EnviarConTokenAsync(HttpMethod.Post, Productos, CrearJson(json));

        Assert.Equal(HttpStatusCode.BadRequest, respuesta.StatusCode);
    }

    [Theory]
    [InlineData("precio", "\"\"")]
    [InlineData("precio", "\"gratis\"")]
    [InlineData("precio", "null")]
    [InlineData("inventario", "1.5")]
    [InlineData("inventario", "99999999999")]
    [InlineData("nombre", "5")]
    [InlineData("categoriaId", "\"\"")]
    [InlineData("categoriaId", "\"Jardin\"")]
    public async Task Dice_que_campo_no_se_pudo_leer(string campo, string valor)
    {
        var cliente = await EntrarComoAsync(ApiConBase.CorreoColaborador);
        var campos = new Dictionary<string, string>
        {
            ["nombre"] = "\"A\"",
            ["descripcion"] = "\"A\"",
            ["precio"] = "1",
            ["sku"] = "\"A\"",
            ["inventario"] = "1",
            ["categoriaId"] = $"\"{CategoriasIniciales.Utensilios}\"",
            [campo] = valor,
        };
        var json = $"{{{string.Join(',', campos.Select(par => $"\"{par.Key}\":{par.Value}"))}}}";

        var respuesta = await cliente.EnviarConTokenAsync(HttpMethod.Post, Productos, CrearJson(json));
        var texto = await respuesta.Content.ReadAsStringAsync(Cancelacion);
        var cuerpo = await respuesta.Content.ReadFromJsonAsync<HttpValidationProblemDetails>(Cancelacion);

        Assert.Equal(HttpStatusCode.BadRequest, respuesta.StatusCode);
        Assert.Equal((campo, "El valor no es válido."), (Assert.Single(cuerpo!.Errors).Key, cuerpo.Errors[campo][0]));
        // El mensaje original de .NET nombra clases internas.
        Assert.DoesNotContain("System.", texto);
        Assert.DoesNotContain(nameof(DatosDeProducto), texto);
    }

    [Fact]
    public async Task Lista_por_paginas_sin_repetir_y_en_orden_alfabetico_del_espanol()
    {
        var cliente = await EntrarComoAsync(ApiConBase.CorreoColaborador);
        foreach (var nombre in (string[])["Aaad", "Áaac", "Aaab"])
        {
            await CrearAsync(cliente, CrearDatos() with { Nombre = nombre });
        }

        for (var i = 0; i < Pagina<ProductoDelPanel>.Tamano; i++)
        {
            await CrearAsync(cliente, CrearDatos());
        }

        var primera = await ListarAsync(cliente, 1);
        var segunda = await ListarAsync(cliente, 2);
        var vacia = await ListarAsync(cliente, 10_000);

        Assert.Equal(["Aaab", "Áaac", "Aaad"], primera.Elementos.Take(3).Select(producto => producto.Nombre));
        Assert.Equal(Pagina<ProductoDelPanel>.Tamano, primera.Elementos.Count);
        Assert.NotEmpty(segunda.Elementos);
        Assert.Empty(primera.Elementos.Select(p => p.Id).Intersect(segunda.Elementos.Select(p => p.Id)));
        Assert.Empty(vacia.Elementos);
        Assert.True(vacia.Total >= 23);
    }

    [Theory]
    [InlineData("CAFETERA buscame")]
    [InlineData("búscame eléc")]
    [InlineData("BÚSCAME")]
    [InlineData(" k-bus ")]
    public async Task Busca_por_parte_del_nombre_o_del_SKU_sin_distinguir_mayusculas_ni_tildes(string texto)
    {
        var cliente = await EntrarComoAsync(ApiConBase.CorreoColaborador);
        var datos = CrearDatos() with { Nombre = "Cafetera búscame electrica", Sku = $"K-BUS-{Guid.NewGuid():N}"[..20] };
        var cafetera = await CrearAsync(cliente, datos);
        var otro = await CrearAsync(cliente, CrearDatos());

        var encontrados = await ListarAsync(cliente, 1, texto);

        Assert.Contains(cafetera.Id, encontrados.Elementos.Select(producto => producto.Id));
        Assert.DoesNotContain(otro.Id, encontrados.Elementos.Select(producto => producto.Id));
        Assert.Equal(encontrados.Elementos.Count, encontrados.Total);
    }

    [Theory]
    [InlineData("%")]
    [InlineData("_")]
    [InlineData("\\")]
    [InlineData("' OR 1=1 --")]
    public async Task Busca_los_simbolos_tal_como_se_escriben(string texto)
    {
        var cliente = await EntrarComoAsync(ApiConBase.CorreoColaborador);
        await CrearAsync(cliente, CrearDatos());

        Assert.Empty((await ListarAsync(cliente, 1, texto)).Elementos);
    }

    [Theory]
    [InlineData("%00")]
    [InlineData("%0A")]
    public async Task Una_busqueda_con_caracteres_de_control_responde_400(string texto)
    {
        var cliente = await EntrarComoAsync(ApiConBase.CorreoColaborador);

        var conControl = await cliente.GetAsync($"{Productos}?buscar={texto}", Cancelacion);
        var muyLarga = await cliente.GetAsync($"{Productos}?buscar={new string('a', 151)}", Cancelacion);

        Assert.Equal(HttpStatusCode.BadRequest, conControl.StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, muyLarga.StatusCode);
    }

    [Fact]
    public async Task El_resumen_cuenta_los_productos_sin_los_eliminados()
    {
        var cliente = await EntrarComoAsync(ApiConBase.CorreoColaborador);
        var antes = await ResumirAsync(cliente);

        await GuardarAsync(inventario: 6, conImagen: true);
        await GuardarAsync(inventario: 5, conImagen: true);
        await GuardarAsync(inventario: 6, conImagen: false);
        await GuardarAsync(inventario: 7, conImagen: false);
        await GuardarAsync(inventario: 0, conImagen: false);
        await GuardarAsync(inventario: 0, conImagen: false, eliminado: true);
        var despues = await ResumirAsync(cliente);

        Assert.Equal(
            new ResumenDeProductos(antes.Total + 5, antes.Publicados + 1, antes.StockBajo + 2, antes.SinImagen + 3),
            despues);
    }

    [Fact]
    public async Task El_resumen_usa_los_nombres_que_espera_el_panel()
    {
        var cliente = await EntrarComoAsync(ApiConBase.CorreoColaborador);

        var resumen = await cliente.GetFromJsonAsync<JsonElement>($"{Productos}/resumen", Cancelacion);

        Assert.Equal(
            ["total", "publicados", "stockBajo", "sinImagen"],
            resumen.EnumerateObject().Select(campo => campo.Name));
    }

    [Theory]
    [InlineData("", "publicado, bajo, sin imagen, ninguno")]
    [InlineData("publicados", "publicado")]
    [InlineData("stockBajo", "bajo, ninguno")]
    [InlineData("sinImagen", "sin imagen, ninguno")]
    public async Task Filtra_la_lista_y_se_combina_con_la_busqueda(string filtro, string esperados)
    {
        var cliente = await EntrarComoAsync(ApiConBase.CorreoColaborador);
        var serie = $"Serie {Guid.NewGuid():N}"[..14];
        await GuardarAsync(6, conImagen: true, $"{serie} 1 publicado");
        await GuardarAsync(5, conImagen: true, $"{serie} 2 bajo");
        await GuardarAsync(6, conImagen: false, $"{serie} 3 sin imagen");
        await GuardarAsync(5, conImagen: false, $"{serie} 4 ninguno");

        var pagina = await ListarAsync(cliente, 1, serie, filtro);

        Assert.Equal(esperados, string.Join(", ", pagina.Elementos.Select(producto => producto.Nombre[17..])));
        Assert.Equal(pagina.Elementos.Count, pagina.Total);
    }

    [Theory]
    [InlineData("agotados")]
    [InlineData("StockBajo")]
    [InlineData("1")]
    public async Task Un_filtro_que_no_existe_responde_400(string filtro)
    {
        var cliente = await EntrarComoAsync(ApiConBase.CorreoColaborador);

        var respuesta = await cliente.GetAsync($"{Productos}?filtro={filtro}", Cancelacion);
        var cuerpo = await respuesta.Content.ReadFromJsonAsync<HttpValidationProblemDetails>(Cancelacion);

        Assert.Equal(HttpStatusCode.BadRequest, respuesta.StatusCode);
        Assert.Equal(["El filtro no es válido."], cuerpo!.Errors["filtro"]);
    }

    [Theory]
    [InlineData(0, 0)]
    [InlineData(20, 1)]
    [InlineData(21, 2)]
    public void Cuenta_las_paginas_con_veinte_productos_en_cada_una(int total, int paginas) =>
        Assert.Equal(paginas, new Pagina<ProductoDelPanel>([], 1, total).Paginas);

    [Theory]
    [InlineData("0")]
    [InlineData("-1")]
    [InlineData("2147483647")]
    [InlineData("uno")]
    public async Task Una_pagina_invalida_responde_400(string pagina)
    {
        var cliente = await EntrarComoAsync(ApiConBase.CorreoColaborador);

        var respuesta = await cliente.GetAsync($"{Productos}?pagina={pagina}", Cancelacion);

        Assert.Equal(HttpStatusCode.BadRequest, respuesta.StatusCode);
    }

    private static DatosDeProducto CrearDatos() =>
        ProductoTests.Datos with { Sku = $"P-{Guid.NewGuid():N}"[..20].ToUpperInvariant() };

    private static StringContent CrearJson(string json) => new(json, new MediaTypeHeaderValue("application/json"));

    private static string Ruta(ProductoDelPanel producto) => $"{Productos}/{producto.Id}?version={producto.Version}";

    private static async Task<ProductoDelPanel> CrearAsync(HttpClient cliente, DatosDeProducto datos) =>
        await LeerAsync(await cliente.EnviarConTokenAsync(HttpMethod.Post, Productos, datos));

    private static async Task<ProductoDelPanel> LeerAsync(HttpResponseMessage respuesta)
    {
        respuesta.EnsureSuccessStatusCode();
        return (await respuesta.Content.ReadFromJsonAsync<ProductoDelPanel>(Cancelacion))!;
    }

    private static async Task<Pagina<ProductoDelPanel>> ListarAsync(HttpClient cliente, int pagina, string buscar = "", string filtro = "") =>
        (await cliente.GetFromJsonAsync<Pagina<ProductoDelPanel>>(
            $"{Productos}?pagina={pagina}&buscar={Uri.EscapeDataString(buscar)}&filtro={filtro}", Cancelacion))!;

    private static async Task<ResumenDeProductos> ResumirAsync(HttpClient cliente) =>
        (await cliente.GetFromJsonAsync<ResumenDeProductos>($"{Productos}/resumen", Cancelacion))!;

    private async Task GuardarAsync(
        int inventario, bool conImagen, string nombre = "Producto", bool eliminado = false)
    {
        var producto = new Producto(CrearDatos() with { Nombre = nombre, Inventario = inventario });
        if (conImagen)
        {
            producto.AgregarImagen(Guid.NewGuid());
        }

        if (eliminado)
        {
            producto.Eliminar();
        }

        using var scope = api.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<CemacoDbContext>();
        db.Add(producto);
        await db.SaveChangesAsync(Cancelacion);
    }

    private static async Task EsConflictoAsync(HttpResponseMessage respuesta, string mensaje)
    {
        Assert.Equal(HttpStatusCode.Conflict, respuesta.StatusCode);
        Assert.Equal(mensaje, (await respuesta.Content.ReadFromJsonAsync<ProblemDetails>(Cancelacion))!.Detail);
    }

    private async Task<HttpClient> EntrarComoAsync(string correo)
    {
        var cliente = api.CrearClienteDelPanel();
        (await cliente.EntrarAsync(correo, ApiConBase.Contrasena)).EnsureSuccessStatusCode();
        return cliente;
    }
}
