using System.ComponentModel.DataAnnotations;
using System.Net;
using System.Net.Http.Json;
using Cemaco.Application.Categorias;
using Cemaco.Application.Productos;
using Cemaco.Domain;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using Microsoft.Extensions.DependencyInjection;

namespace Cemaco.Tests;

[Collection<ColeccionConBase>]
public class CategoriasTests(ApiConBase api)
{
    private const string Categorias = "/api/panel/categorias";

    private static CancellationToken Cancelacion => TestContext.Current.CancellationToken;

    [Fact]
    public async Task Un_colaborador_crea_y_renombra_una_categoria_y_la_tienda_la_muestra()
    {
        var cliente = await EntrarComoAsync(ApiConBase.CorreoColaborador);
        var (nombre, nuevoNombre) = (CrearNombre(), CrearNombre());

        var creacion = await cliente.EnviarConTokenAsync(HttpMethod.Post, Categorias, new { nombre = $" {nombre} " });
        var creada = await creacion.Content.ReadFromJsonAsync<OpcionDeCategoria>(Cancelacion);
        var alCrear = await ListarEnTiendaAsync();
        var cambio = await cliente.EnviarConTokenAsync(
            HttpMethod.Put, $"{Categorias}/{creada!.Id}", new { nombre = nuevoNombre });
        var alRenombrar = await ListarEnTiendaAsync();

        Assert.Equal(HttpStatusCode.Created, creacion.StatusCode);
        Assert.Contains(creada with { Nombre = nombre }, alCrear);
        Assert.Equal(HttpStatusCode.OK, cambio.StatusCode);
        Assert.Contains(creada with { Nombre = nuevoNombre }, alRenombrar);
        Assert.Equal(
            alRenombrar, await cliente.GetFromJsonAsync<List<OpcionDeCategoria>>(Categorias, Cancelacion));
    }

    [Fact]
    public async Task Solo_el_administrador_elimina()
    {
        var colaborador = await EntrarComoAsync(ApiConBase.CorreoColaborador);
        var administrador = await EntrarComoAsync(ApiConBase.CorreoAdministrador);
        var categoria = await CrearAsync(colaborador, CrearNombre());
        var ruta = $"{Categorias}/{categoria.Id}";

        var delColaborador = await colaborador.EnviarConTokenAsync(HttpMethod.Delete, ruta);
        var sigueAhi = await ListarEnTiendaAsync();
        var delAdministrador = await administrador.EnviarConTokenAsync(HttpMethod.Delete, ruta);

        Assert.Equal(HttpStatusCode.Forbidden, delColaborador.StatusCode);
        Assert.Contains(categoria, sigueAhi);
        Assert.Equal(HttpStatusCode.NoContent, delAdministrador.StatusCode);
        Assert.DoesNotContain(categoria, await ListarEnTiendaAsync());
    }

    [Fact]
    public async Task El_colaborador_recibe_403_antes_de_buscar_una_categoria_inexistente()
    {
        var colaborador = await EntrarComoAsync(ApiConBase.CorreoColaborador);

        var respuesta = await colaborador.EnviarConTokenAsync(HttpMethod.Delete, $"{Categorias}/{Guid.NewGuid()}");

        Assert.Equal(HttpStatusCode.Forbidden, respuesta.StatusCode);
    }

    [Theory]
    [InlineData(false)]
    [InlineData(true)]
    public async Task No_elimina_una_categoria_con_productos_aunque_esten_eliminados(bool eliminado)
    {
        var cliente = await EntrarComoAsync(ApiConBase.CorreoAdministrador);
        var categoria = await CrearAsync(cliente, CrearNombre());
        var producto = await CrearProductoAsync(cliente, categoria.Id);
        if (eliminado)
        {
            await cliente.EnviarConTokenAsync(HttpMethod.Delete, $"/api/panel/productos/{producto.Id}");
        }

        var respuesta = await cliente.EnviarConTokenAsync(HttpMethod.Delete, $"{Categorias}/{categoria.Id}");

        await EsConflictoAsync(
            respuesta, "No se puede eliminar: tiene productos. También cuentan los eliminados, porque se conservan.");
        Assert.Contains(categoria, await ListarEnTiendaAsync());
    }

    [Fact]
    public async Task Si_varias_personas_eliminan_a_la_vez_solo_una_lo_consigue_y_nadie_ve_una_falla()
    {
        var cliente = await EntrarComoAsync(ApiConBase.CorreoAdministrador);
        var categoria = await CrearAsync(cliente, CrearNombre());

        var respuestas = await Task.WhenAll(Enumerable.Range(0, 10).Select(_ =>
            cliente.EnviarConTokenAsync(HttpMethod.Delete, $"{Categorias}/{categoria.Id}")));

        Assert.Single(respuestas, respuesta => respuesta.StatusCode == HttpStatusCode.NoContent);
        // 404 si llegó después; 409 si ambas alcanzaron a leerla.
        Assert.Equal(9, respuestas.Count(respuesta =>
            respuesta.StatusCode is HttpStatusCode.NotFound or HttpStatusCode.Conflict));
    }

    [Theory]
    [InlineData("Jardín")]
    [InlineData("jardin")]
    [InlineData(" JARDÍN ")]
    public async Task No_repite_un_nombre_aunque_cambien_las_mayusculas_o_las_tildes(string parecido)
    {
        var cliente = await EntrarComoAsync(ApiConBase.CorreoColaborador);
        var sufijo = CrearNombre();
        await CrearAsync(cliente, $"Jardín {sufijo}");
        var otra = await CrearAsync(cliente, CrearNombre());
        var repetido = new { nombre = $"{parecido.Trim()} {sufijo}" };

        var alCrear = await cliente.EnviarConTokenAsync(HttpMethod.Post, Categorias, repetido);
        var alRenombrar = await cliente.EnviarConTokenAsync(HttpMethod.Put, $"{Categorias}/{otra.Id}", repetido);

        await EsConflictoAsync(alCrear, "Ya existe una categoría con ese nombre.");
        await EsConflictoAsync(alRenombrar, "Ya existe una categoría con ese nombre.");
    }

    [Fact]
    public async Task La_enie_no_es_una_n()
    {
        var cliente = await EntrarComoAsync(ApiConBase.CorreoColaborador);
        var sufijo = CrearNombre();

        await CrearAsync(cliente, $"Ano {sufijo}");
        await CrearAsync(cliente, $"Año {sufijo}");
    }

    [Theory]
    [InlineData("  ", "Escribe el nombre.")]
    [InlineData("Baños\n", "El nombre tiene caracteres no válidos.")]
    [InlineData("123456789012345678901234567890123456789012345678901", "El nombre acepta hasta 50 caracteres.")]
    public async Task Rechaza_un_nombre_invalido(string nombre, string mensaje)
    {
        var cliente = await EntrarComoAsync(ApiConBase.CorreoColaborador);

        var respuesta = await cliente.EnviarConTokenAsync(HttpMethod.Post, Categorias, new { nombre });
        var cuerpo = await respuesta.Content.ReadFromJsonAsync<HttpValidationProblemDetails>(Cancelacion);

        Assert.Equal(HttpStatusCode.BadRequest, respuesta.StatusCode);
        Assert.Equal([mensaje], cuerpo!.Errors["nombre"]);
        // La entidad se protege sola, aunque no se llegue por la API.
        Assert.Throws<ValidationException>(() => new Categoria(new() { Nombre = nombre }));
    }

    [Fact]
    public async Task Sin_sesion_o_sin_token_CSRF_no_se_modifica_nada()
    {
        var anonimo = api.CrearClienteDelPanel();
        var cliente = await EntrarComoAsync(ApiConBase.CorreoAdministrador);
        var ruta = $"{Categorias}/{CategoriasIniciales.Utensilios}";
        var antes = await ListarEnTiendaAsync();

        var sinSesion = new[]
        {
            await anonimo.GetAsync(Categorias, Cancelacion),
            await anonimo.EnviarConTokenAsync(HttpMethod.Post, Categorias, new { nombre = "Otra" }),
            await anonimo.EnviarConTokenAsync(HttpMethod.Put, ruta, new { nombre = "Otra" }),
            await anonimo.EnviarConTokenAsync(HttpMethod.Delete, ruta),
        };
        var sinToken = new[]
        {
            await cliente.PostAsJsonAsync(Categorias, new { nombre = "Otra" }, Cancelacion),
            await cliente.PutAsJsonAsync(ruta, new { nombre = "Otra" }, Cancelacion),
            await cliente.DeleteAsync(ruta, Cancelacion),
        };

        Assert.All(sinSesion, respuesta => Assert.Equal(HttpStatusCode.Unauthorized, respuesta.StatusCode));
        Assert.All(sinToken, respuesta => Assert.Equal(HttpStatusCode.BadRequest, respuesta.StatusCode));
        Assert.Equal(antes, await ListarEnTiendaAsync());
    }

    [Fact]
    public async Task Una_categoria_que_no_existe_responde_404()
    {
        var cliente = await EntrarComoAsync(ApiConBase.CorreoAdministrador);
        var ruta = $"{Categorias}/{Guid.NewGuid()}";

        var renombrar = await cliente.EnviarConTokenAsync(HttpMethod.Put, ruta, new { nombre = CrearNombre() });
        var eliminar = await cliente.EnviarConTokenAsync(HttpMethod.Delete, ruta);

        Assert.Equal(HttpStatusCode.NotFound, renombrar.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, eliminar.StatusCode);
    }

    [Fact]
    public async Task No_se_guarda_un_producto_en_una_categoria_que_no_existe()
    {
        var cliente = await EntrarComoAsync(ApiConBase.CorreoColaborador);

        var respuesta = await cliente.EnviarConTokenAsync(
            HttpMethod.Post, "/api/panel/productos", CrearDatosDeProducto(Guid.NewGuid()));

        await EsConflictoAsync(respuesta, "La categoría elegida ya no existe. Elige otra.");
    }

    [Fact]
    public void Al_migrar_cada_producto_conserva_la_categoria_que_tenia()
    {
        var claves = new Dictionary<string, Guid>
        {
            ["OllasYSartenes"] = CategoriasIniciales.OllasYSartenes,
            ["Electrodomesticos"] = CategoriasIniciales.Electrodomesticos,
            ["MesaYVajilla"] = CategoriasIniciales.MesaYVajilla,
            ["Utensilios"] = CategoriasIniciales.Utensilios,
        };

        api.UsarComoMigraciones("categorias", ApiConBase.Cuentas, db =>
        {
            db.GetService<IMigrator>().Migrate("AgregarNumerosDeSku");
            foreach (var clave in claves.Keys)
            {
                db.Database.ExecuteSql($"""
                    INSERT INTO "Productos"
                        ("Id", "Nombre", "Descripcion", "Precio", "Sku", "Inventario", "Categoria", "Imagenes", "Eliminado")
                    VALUES (uuidv7(), 'A', 'A', 1, {clave}, 1, {clave}, ARRAY[]::uuid[], false)
                    """);
            }

            db.Database.Migrate();

            Assert.Equal(
                claves.ToDictionary(par => par.Key.ToUpperInvariant(), par => par.Value),
                db.Productos.ToDictionary(producto => producto.Sku.ToUpper(), producto => producto.CategoriaId));
        });
    }

    private static string CrearNombre() => $"Prueba {Guid.NewGuid():N}"[..20];

    private static DatosDeProducto CrearDatosDeProducto(Guid categoria) =>
        ProductoTests.Datos with { Sku = $"C-{Guid.NewGuid():N}"[..20], CategoriaId = categoria };

    private static async Task<ProductoDelPanel> CrearProductoAsync(HttpClient cliente, Guid categoria)
    {
        var respuesta = await cliente.EnviarConTokenAsync(
            HttpMethod.Post, "/api/panel/productos", CrearDatosDeProducto(categoria));
        respuesta.EnsureSuccessStatusCode();
        return (await respuesta.Content.ReadFromJsonAsync<ProductoDelPanel>(Cancelacion))!;
    }

    private static async Task<OpcionDeCategoria> CrearAsync(HttpClient cliente, string nombre)
    {
        var respuesta = await cliente.EnviarConTokenAsync(HttpMethod.Post, Categorias, new { nombre });
        respuesta.EnsureSuccessStatusCode();
        return (await respuesta.Content.ReadFromJsonAsync<OpcionDeCategoria>(Cancelacion))!;
    }

    private async Task<List<OpcionDeCategoria>> ListarEnTiendaAsync() =>
        (await api.CreateClient().GetFromJsonAsync<List<OpcionDeCategoria>>("/api/categorias", Cancelacion))!;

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
