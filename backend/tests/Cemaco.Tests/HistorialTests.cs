using System.Net;
using System.Net.Http.Json;
using Cemaco.Application;
using Cemaco.Application.Categorias;
using Cemaco.Application.Productos;
using Cemaco.Domain;

namespace Cemaco.Tests;

[Collection<ColeccionConBase>]
public class HistorialTests(ApiConBase api)
{
    private const string Historial = "/api/panel/historial";
    private const string Productos = "/api/panel/productos";
    private const string Categorias = "/api/panel/categorias";

    private static CancellationToken Cancelacion => TestContext.Current.CancellationToken;

    [Fact]
    public async Task Guarda_quien_creo_edito_y_elimino_un_producto_y_que_cambio()
    {
        var colaborador = await EntrarComoAsync(ApiConBase.CorreoColaborador);
        var administrador = await EntrarComoAsync(ApiConBase.CorreoAdministrador);
        var datos = CrearDatos();
        var antes = DateTimeOffset.UtcNow;
        var producto = await CrearAsync(colaborador, datos);

        await EditarAsync(colaborador, producto, datos with
        {
            Precio = 1234.5m,
            Inventario = 8,
            CategoriaId = CategoriasIniciales.Utensilios,
            Descripcion = "Otra descripción",
        });
        await administrador.EnviarConTokenAsync(HttpMethod.Delete, $"{Productos}/{producto.Id}");

        var cambios = (await LeerAsync(administrador, producto.Id)).Elementos;
        Assert.Equal(
            [
                (AccionDelPanel.Eliminar, ApiConBase.CorreoAdministrador),
                (AccionDelPanel.Editar, ApiConBase.CorreoColaborador),
                (AccionDelPanel.Crear, ApiConBase.CorreoColaborador),
            ],
            cambios.Select(cambio => (cambio.Accion, cambio.Responsable)));
        Assert.Equal(
            [
                $"Precio: Q{datos.Precio} → Q1,234.50",
                $"Inventario: {datos.Inventario} → 8",
                "Categoría: Ollas y sartenes → Utensilios",
                "Descripción",
            ],
            cambios[1].Detalles);
        Assert.All(cambios, cambio =>
        {
            Assert.Equal((ElementoDelPanel.Producto, datos.Nombre), (cambio.Elemento, cambio.Nombre));
            Assert.InRange(cambio.Fecha, antes.AddMinutes(-1), antes.AddMinutes(1));
        });
    }

    [Fact]
    public async Task Guarda_los_cambios_de_las_imagenes()
    {
        var administrador = await EntrarComoAsync(ApiConBase.CorreoAdministrador);
        var producto = await CrearAsync(administrador, CrearDatos());
        producto = await CambiarImagenesAsync(administrador, HttpMethod.Post, producto, "", CrearImagen());
        producto = await CambiarImagenesAsync(administrador, HttpMethod.Post, producto, "", CrearImagen());
        // Guardar el mismo orden no es un cambio.
        producto = await CambiarImagenesAsync(administrador, HttpMethod.Put, producto, "", producto.Imagenes);
        producto = await CambiarImagenesAsync(administrador, HttpMethod.Put, producto, "", producto.Imagenes.Reverse());
        await CambiarImagenesAsync(administrador, HttpMethod.Delete, producto, $"/{producto.Imagenes[0]}", null);

        var cambios = (await LeerAsync(administrador, producto.Id)).Elementos;

        Assert.Equal(
            ["Imagen eliminada", "Orden de las imágenes", "Imagen agregada", "Imagen agregada"],
            cambios.SelectMany(cambio => cambio.Detalles));
    }

    [Fact]
    public async Task Guarda_los_cambios_de_una_categoria_aunque_ya_no_exista()
    {
        var administrador = await EntrarComoAsync(ApiConBase.CorreoAdministrador);
        var (nombre, nuevo) = ($"Prueba {Guid.NewGuid():N}", $"Prueba {Guid.NewGuid():N}");
        var creacion = await administrador.EnviarConTokenAsync(HttpMethod.Post, Categorias, new { nombre });
        var categoria = (await creacion.Content.ReadFromJsonAsync<OpcionDeCategoria>(Cancelacion))!;
        var ruta = $"{Categorias}/{categoria.Id}";

        await administrador.EnviarConTokenAsync(HttpMethod.Put, ruta, new { nombre = nuevo });
        await administrador.EnviarConTokenAsync(HttpMethod.Put, ruta, new { nombre = nuevo });
        await administrador.EnviarConTokenAsync(HttpMethod.Delete, ruta);

        var cambios = (await LeerAsync(administrador, categoria.Id)).Elementos;
        Assert.Equal(
            [
                (AccionDelPanel.Eliminar, nuevo, ""),
                (AccionDelPanel.Editar, nuevo, $"Nombre: {nombre} → {nuevo}"),
                (AccionDelPanel.Crear, nombre, ""),
            ],
            cambios.Select(cambio => (cambio.Accion, cambio.Nombre, string.Join(", ", cambio.Detalles))));
    }

    [Fact]
    public async Task No_registra_lo_que_no_cambio_ni_lo_que_se_rechazo()
    {
        var administrador = await EntrarComoAsync(ApiConBase.CorreoAdministrador);
        var (otros, datos) = (CrearDatos(), CrearDatos());
        await CrearAsync(administrador, otros);
        var producto = await CrearAsync(administrador, datos);

        var sinCambios = await EditarAsync(administrador, producto, datos);
        var skuRepetido = await EditarAsync(administrador, producto, datos with { Sku = otros.Sku, Precio = 1 });

        Assert.Equal(HttpStatusCode.OK, sinCambios.StatusCode);
        Assert.Equal(HttpStatusCode.Conflict, skuRepetido.StatusCode);
        Assert.Equal(
            AccionDelPanel.Crear, Assert.Single((await LeerAsync(administrador, producto.Id)).Elementos).Accion);
    }

    [Fact]
    public async Task Solo_el_administrador_lo_ve()
    {
        var colaborador = await EntrarComoAsync(ApiConBase.CorreoColaborador);

        var delColaborador = await colaborador.GetAsync(Historial, Cancelacion);
        var sinSesion = await api.CrearClienteDelPanel().GetAsync(Historial, Cancelacion);

        Assert.Equal(HttpStatusCode.Forbidden, delColaborador.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, sinSesion.StatusCode);
    }

    [Fact]
    public async Task Sin_filtro_trae_los_de_todos_del_mas_nuevo_al_mas_viejo_y_por_paginas()
    {
        var administrador = await EntrarComoAsync(ApiConBase.CorreoAdministrador);
        for (var i = 0; i <= Pagina<Cambio>.Tamano; i++)
        {
            await CrearAsync(administrador, CrearDatos());
        }

        var primera = (await administrador.GetFromJsonAsync<Pagina<Cambio>>(Historial, Cancelacion))!;
        var segunda = (await administrador.GetFromJsonAsync<Pagina<Cambio>>($"{Historial}?pagina=2", Cancelacion))!;
        var invalida = await administrador.GetAsync($"{Historial}?pagina=0", Cancelacion);

        Assert.Equal(Pagina<Cambio>.Tamano, primera.Elementos.Count);
        Assert.True(primera.Total > Pagina<Cambio>.Tamano);
        Assert.NotEmpty(segunda.Elementos);
        var ids = primera.Elementos.Concat(segunda.Elementos).Select(cambio => cambio.Id).ToList();
        Assert.Equal(ids.Distinct().OrderDescending(), ids);
        Assert.Equal(HttpStatusCode.BadRequest, invalida.StatusCode);
    }

    private async Task<HttpClient> EntrarComoAsync(string correo)
    {
        var cliente = api.CrearClienteDelPanel();
        (await cliente.EntrarAsync(correo, ApiConBase.Contrasena)).EnsureSuccessStatusCode();
        return cliente;
    }

    private static DatosDeProducto CrearDatos() => ProductoTests.Datos with { Sku = $"H-{Guid.NewGuid():N}"[..20] };

    private static ByteArrayContent CrearImagen() => new(ImagenDePrueba.Crear());

    private static async Task<ProductoDelPanel> CrearAsync(HttpClient cliente, DatosDeProducto datos)
    {
        var respuesta = await cliente.EnviarConTokenAsync(HttpMethod.Post, Productos, datos);
        return (await respuesta.EnsureSuccessStatusCode().Content.ReadFromJsonAsync<ProductoDelPanel>(Cancelacion))!;
    }

    private static Task<HttpResponseMessage> EditarAsync(
        HttpClient cliente, ProductoDelPanel producto, DatosDeProducto datos) =>
        cliente.EnviarConTokenAsync(HttpMethod.Put, $"{Productos}/{producto.Id}?version={producto.Version}", datos);

    private static async Task<ProductoDelPanel> CambiarImagenesAsync(
        HttpClient cliente, HttpMethod metodo, ProductoDelPanel producto, string ruta, object? cuerpo)
    {
        var respuesta = await cliente.EnviarConTokenAsync(
            metodo, $"{Productos}/{producto.Id}/imagenes{ruta}?version={producto.Version}", cuerpo);
        return (await respuesta.EnsureSuccessStatusCode().Content.ReadFromJsonAsync<ProductoDelPanel>(Cancelacion))!;
    }

    private static async Task<Pagina<Cambio>> LeerAsync(HttpClient cliente, Guid elemento) =>
        (await cliente.GetFromJsonAsync<Pagina<Cambio>>($"{Historial}?elemento={elemento}", Cancelacion))!;

    private sealed record Cambio(
        long Id,
        DateTimeOffset Fecha,
        string Responsable,
        AccionDelPanel Accion,
        ElementoDelPanel Elemento,
        Guid ElementoId,
        string Nombre,
        string[] Detalles);
}
