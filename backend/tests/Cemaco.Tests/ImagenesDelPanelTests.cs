using System.Net;
using System.Net.Http.Json;
using Cemaco.Application.Productos;
using Cemaco.Infrastructure;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using SkiaSharp;

namespace Cemaco.Tests;

[Collection<ColeccionConBase>]
public class ImagenesDelPanelTests(ApiConBase api)
{
    private const string Productos = "/api/panel/productos";

    private static CancellationToken Cancelacion => TestContext.Current.CancellationToken;

    [Fact]
    public async Task Un_colaborador_sube_ordena_ve_y_quita_imagenes()
    {
        var cliente = await EntrarAsync(api);
        var ruta = await CrearProductoAsync(cliente);

        var primera = await LeerAsync(await SubirAsync(cliente, ruta));
        var (a, b) = (primera.Imagenes[0], (await LeerAsync(await SubirAsync(cliente, ruta))).Imagenes[1]);
        var version = (await BuscarAsync(cliente, ruta)).Version;
        var ordenado = await LeerAsync(await cliente.EnviarConTokenAsync(
            HttpMethod.Put, $"{ruta}/imagenes?version={version}", new[] { b, a }));
        var imagen = await cliente.GetAsync($"{ruta}/imagenes/{b}", Cancelacion);
        var sinLaPrincipal = await LeerAsync(await QuitarAsync(cliente, ruta, b, ordenado.Version));

        Assert.True(primera.VisibleEnTienda);
        Assert.Equal([b, a], ordenado.Imagenes);
        Assert.Equal("image/webp", imagen.Content.Headers.ContentType?.MediaType);
        Assert.Equal(["nosniff"], imagen.Headers.GetValues("X-Content-Type-Options"));
        Assert.Equal([a], sinLaPrincipal.Imagenes);
        Assert.Equal(HttpStatusCode.NotFound, (await cliente.GetAsync($"{ruta}/imagenes/{b}", Cancelacion)).StatusCode);
        Assert.Equal(2, ContarArchivos(a));
        Assert.Equal(0, ContarArchivos(b));
    }

    [Fact]
    public async Task Entrega_la_miniatura_solo_si_se_pide()
    {
        var cliente = await EntrarAsync(api);
        var ruta = await CrearProductoAsync(cliente);
        var imagen = (await LeerAsync(await SubirAsync(cliente, ruta, archivo: ImagenDePrueba.Crear(900, 600)))).Imagenes[0];

        var completa = await cliente.GetByteArrayAsync($"{ruta}/imagenes/{imagen}", Cancelacion);
        var miniatura = await cliente.GetByteArrayAsync($"{ruta}/imagenes/{imagen}?miniatura=true", Cancelacion);

        Assert.Equal(900, SKBitmap.DecodeBounds(completa).Width);
        Assert.Equal(480, SKBitmap.DecodeBounds(miniatura).Width);
    }

    [Fact]
    public async Task Sin_sesion_no_se_puede_ver_una_imagen_aunque_se_conozca_su_direccion()
    {
        var cliente = await EntrarAsync(api);
        var ruta = await CrearProductoAsync(cliente);
        var imagen = (await LeerAsync(await SubirAsync(cliente, ruta))).Imagenes[0];

        var respuesta = await api.CrearClienteDelPanel().GetAsync($"{ruta}/imagenes/{imagen}", Cancelacion);

        Assert.Equal(HttpStatusCode.Unauthorized, respuesta.StatusCode);
    }

    [Fact]
    public async Task Una_imagen_solo_se_ve_y_se_quita_desde_su_producto()
    {
        var cliente = await EntrarAsync(api);
        var (suya, otra) = (await CrearProductoAsync(cliente), await CrearProductoAsync(cliente));
        var imagen = (await LeerAsync(await SubirAsync(cliente, suya))).Imagenes[0];

        var ver = await cliente.GetAsync($"{otra}/imagenes/{imagen}", Cancelacion);
        var quitar = await QuitarAsync(cliente, otra, imagen, (await BuscarAsync(cliente, otra)).Version);

        Assert.Equal(HttpStatusCode.NotFound, ver.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, quitar.StatusCode);
        Assert.Equal(2, ContarArchivos(imagen));
    }

    [Fact]
    public async Task Rechaza_la_septima_imagen_y_no_guarda_su_archivo()
    {
        var cliente = await EntrarAsync(api);
        var ruta = await CrearProductoAsync(cliente);
        for (var i = 0; i < 6; i++)
        {
            await LeerAsync(await SubirAsync(cliente, ruta));
        }

        var antes = ContarArchivos();
        var septima = await SubirAsync(cliente, ruta);

        await EsProblemaAsync(septima, HttpStatusCode.Conflict, "Un producto acepta hasta 6 imágenes.");
        Assert.Equal(antes, ContarArchivos());
    }

    [Fact]
    public async Task Rechaza_un_archivo_que_no_es_imagen_aunque_diga_serlo()
    {
        var cliente = await EntrarAsync(api);
        var ruta = await CrearProductoAsync(cliente);
        var svg = new StringContent("<svg xmlns='http://www.w3.org/2000/svg'/>", null, "image/jpeg");

        var version = (await BuscarAsync(cliente, ruta)).Version;
        var respuesta = await cliente.EnviarConTokenAsync(HttpMethod.Post, $"{ruta}/imagenes?version={version}", svg);

        await EsProblemaAsync(respuesta, HttpStatusCode.BadRequest, "Solo se aceptan imágenes JPG, PNG o WebP.");
    }

    [Fact]
    public async Task Si_la_base_rechaza_el_cambio_no_queda_un_archivo_sin_producto()
    {
        var ruta = await CrearProductoAsync(await EntrarAsync(api));
        var storage = new OtraPersonaEditaMientrasSeGuarda(api, Guid.Parse(ruta.Split('/')[^1]));
        using var apiConChoque = api.WithWebHostBuilder(builder => builder
            .ConfigureTestServices(services => services.AddSingleton<IImagenStorage>(storage)));
        var antes = ContarArchivos();

        var respuesta = await SubirAsync(await EntrarAsync(apiConChoque), ruta);

        Assert.Equal(HttpStatusCode.Conflict, respuesta.StatusCode);
        Assert.Equal(antes + 2, storage.ArchivosAlGuardar);
        Assert.Equal(antes, ContarArchivos());
    }

    // Sin este aviso, quien cambia una imagen recibiría la versión nueva sin haber visto el cambio de la otra
    // persona, y al guardar sus datos lo borraría.
    [Fact]
    public async Task No_cambia_las_imagenes_si_otra_persona_modifico_el_producto()
    {
        var cliente = await EntrarAsync(api);
        var ruta = await CrearProductoAsync(cliente);
        await SubirAsync(cliente, ruta);
        var alAbrir = await LeerAsync(await SubirAsync(cliente, ruta));
        var datos = ProductoTests.Datos with { Sku = alAbrir.Sku, Precio = 99 };
        await LeerAsync(await cliente.EnviarConTokenAsync(HttpMethod.Put, $"{ruta}?version={alAbrir.Version}", datos));
        var archivos = ContarArchivos();

        var respuestas = new[]
        {
            await SubirAsync(cliente, ruta, alAbrir.Version),
            await cliente.EnviarConTokenAsync(
                HttpMethod.Put, $"{ruta}/imagenes?version={alAbrir.Version}", alAbrir.Imagenes.Reverse()),
            await QuitarAsync(cliente, ruta, alAbrir.Imagenes[0], alAbrir.Version),
        };

        foreach (var respuesta in respuestas)
        {
            await EsProblemaAsync(
                respuesta, HttpStatusCode.Conflict, "Otra persona modificó este producto. Vuelve a cargarlo antes de guardar.");
        }

        Assert.Equal(alAbrir.Imagenes, (await BuscarAsync(cliente, ruta)).Imagenes);
        Assert.Equal(archivos, ContarArchivos());
    }

    [Fact]
    public async Task No_cambia_las_imagenes_sin_decir_que_version_se_tenia_en_pantalla()
    {
        var cliente = await EntrarAsync(api);
        var ruta = await CrearProductoAsync(cliente);
        var imagen = (await LeerAsync(await SubirAsync(cliente, ruta))).Imagenes[0];

        var respuestas = new[]
        {
            await cliente.EnviarConTokenAsync(
                HttpMethod.Post, $"{ruta}/imagenes", new ByteArrayContent(ImagenDePrueba.Crear())),
            await cliente.EnviarConTokenAsync(HttpMethod.Put, $"{ruta}/imagenes", new[] { imagen }),
            await cliente.EnviarConTokenAsync(HttpMethod.Delete, $"{ruta}/imagenes/{imagen}"),
        };

        Assert.All(respuestas, respuesta => Assert.Equal(HttpStatusCode.BadRequest, respuesta.StatusCode));
        Assert.Equal([imagen], (await BuscarAsync(cliente, ruta)).Imagenes);
    }

    [Theory]
    [InlineData(5 * 1024 * 1024, HttpStatusCode.BadRequest)]
    [InlineData((5 * 1024 * 1024) + 1, HttpStatusCode.RequestEntityTooLarge)]
    public async Task Acepta_archivos_de_hasta_5_MB(int peso, HttpStatusCode esperado)
    {
        // El límite lo aplica Kestrel; el servidor en memoria lo ignora. La sesión sirve en los dos.
        using var apiConKestrel = api.WithWebHostBuilder(_ => { });
        apiConKestrel.UseKestrel(0);
        var cliente = await EntrarAsync(api);
        var ruta = await CrearProductoAsync(cliente);
        var version = (await BuscarAsync(cliente, ruta)).Version;
        var (cookies, token) = await LeerSesionYTokenAsync();
        var peticion = new HttpRequestMessage(HttpMethod.Post, $"{ruta}/imagenes?version={version}")
        {
            Content = new ByteArrayContent(new byte[peso]),
            Headers = { { "Cookie", cookies }, { "RequestVerificationToken", token } },
        };
        // Espera la respuesta antes de enviar el archivo. Sin esto, Kestrel corta la conexión a medio envío.
        peticion.Headers.ExpectContinue = true;

        // Son ceros: si el peso se acepta, se rechaza después por no ser una imagen.
        var respuesta = await apiConKestrel.CreateClient().SendAsync(peticion, Cancelacion);

        Assert.Equal(esperado, respuesta.StatusCode);
        Assert.Equal("application/problem+json", respuesta.Content.Headers.ContentType?.MediaType);
        Assert.Equal(
            esperado == HttpStatusCode.BadRequest ? "Solo se aceptan imágenes JPG, PNG o WebP." : null,
            (await respuesta.Content.ReadFromJsonAsync<ProblemDetails>(Cancelacion))!.Detail);
    }

    private static async Task<HttpClient> EntrarAsync(WebApplicationFactory<Program> fabrica)
    {
        var cliente = fabrica.CrearClienteDelPanel();
        (await cliente.EntrarAsync(ApiConBase.CorreoColaborador, ApiConBase.Contrasena)).EnsureSuccessStatusCode();
        return cliente;
    }

    /// <summary>Entra y devuelve las cookies a mano, porque por HTTP el cliente no envía las que son Secure.</summary>
    private async Task<(string Cookies, string Token)> LeerSesionYTokenAsync()
    {
        var entrada = await api.CrearClienteDelPanel().EntrarAsync(ApiConBase.CorreoColaborador, ApiConBase.Contrasena);
        var cliente = api.CreateClient(new() { HandleCookies = false });
        cliente.DefaultRequestHeaders.Add("Cookie", LeerCookies(entrada));
        // Trae las dos: la de CSRF y la de sesión, que se renueva en cada petición.
        var csrf = await cliente.GetAsync("/api/panel/csrf", Cancelacion);
        var cuerpo = await csrf.Content.ReadFromJsonAsync<Dictionary<string, string>>(Cancelacion);

        return (LeerCookies(csrf), cuerpo!["token"]);
    }

    private static string LeerCookies(HttpResponseMessage respuesta) =>
        string.Join("; ", respuesta.Headers.GetValues("Set-Cookie").Select(cookie => cookie.Split(';')[0]));

    private static async Task<string> CrearProductoAsync(HttpClient cliente)
    {
        var datos = ProductoTests.Datos with { Sku = $"I-{Guid.NewGuid():N}"[..20] };
        var respuesta = await cliente.EnviarConTokenAsync(HttpMethod.Post, Productos, datos);
        return $"{Productos}/{(await LeerAsync(respuesta)).Id}";
    }

    /// <summary>Si no se indica la versión, usa la actual.</summary>
    private static async Task<HttpResponseMessage> SubirAsync(
        HttpClient cliente, string ruta, uint? version = null, byte[]? archivo = null)
    {
        version ??= (await BuscarAsync(cliente, ruta)).Version;
        return await cliente.EnviarConTokenAsync(
            HttpMethod.Post,
            $"{ruta}/imagenes?version={version}",
            new ByteArrayContent(archivo ?? ImagenDePrueba.Crear()));
    }

    private static Task<HttpResponseMessage> QuitarAsync(HttpClient cliente, string ruta, Guid imagen, uint version) =>
        cliente.EnviarConTokenAsync(HttpMethod.Delete, $"{ruta}/imagenes/{imagen}?version={version}");

    private static async Task<ProductoDelPanel> BuscarAsync(HttpClient cliente, string ruta) =>
        (await cliente.GetFromJsonAsync<ProductoDelPanel>(ruta, Cancelacion))!;

    private static async Task<ProductoDelPanel> LeerAsync(HttpResponseMessage respuesta)
    {
        respuesta.EnsureSuccessStatusCode();
        return (await respuesta.Content.ReadFromJsonAsync<ProductoDelPanel>(Cancelacion))!;
    }

    private static async Task EsProblemaAsync(HttpResponseMessage respuesta, HttpStatusCode codigo, string mensaje)
    {
        Assert.Equal(codigo, respuesta.StatusCode);
        Assert.Equal(mensaje, (await respuesta.Content.ReadFromJsonAsync<ProblemDetails>(Cancelacion))!.Detail);
    }

    /// <summary>De una imagen deben ser dos, la completa y la miniatura. Sin indicarla, cuenta todos.</summary>
    private int ContarArchivos(Guid? imagen = null) =>
        Directory.GetFiles(api.CarpetaDeImagenes, $"{imagen:N}*").Length;

    /// <summary>Guarda el archivo de verdad y, justo después, simula que alguien más editó el producto.</summary>
    private sealed class OtraPersonaEditaMientrasSeGuarda(ApiConBase api, Guid productoId) : IImagenStorage
    {
        private readonly IImagenStorage _real = api.Services.GetRequiredService<IImagenStorage>();

        public int ArchivosAlGuardar { get; private set; }

        public async Task GuardarAsync(Guid id, ImagenConvertida imagen, CancellationToken cancelacion)
        {
            await _real.GuardarAsync(id, imagen, cancelacion);
            ArchivosAlGuardar = Directory.GetFiles(api.CarpetaDeImagenes).Length;

            using var scope = api.Services.CreateScope();
            await scope.ServiceProvider.GetRequiredService<CemacoDbContext>().Productos
                .Where(producto => producto.Id == productoId)
                .ExecuteUpdateAsync(cambio => cambio.SetProperty(producto => producto.Inventario, 99), cancelacion);
        }

        public Task<Stream?> AbrirAsync(Guid id, bool miniatura, CancellationToken cancelacion) =>
            _real.AbrirAsync(id, miniatura, cancelacion);

        public Task BorrarAsync(Guid id) => _real.BorrarAsync(id);
    }
}
