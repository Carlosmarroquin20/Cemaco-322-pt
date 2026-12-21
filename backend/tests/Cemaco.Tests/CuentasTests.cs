using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Cemaco.Domain;
using Cemaco.Infrastructure;
using Cemaco.Infrastructure.Clientes;
using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace Cemaco.Tests;

[Collection<ColeccionConBase>]
public class CuentasTests(ApiConBase api)
{
    private const string Cuenta = "/api/cuenta";
    private const string Sesion = "/api/cuenta/sesion";
    private const string RutaTarjeta = "/api/cuenta/tarjeta";
    private const string RutaDatos = "/api/cuenta/tarjeta/datos";
    private const string Contrasena = "clave-de-un-cliente";
    private const string ContrasenaIncorrecta = "clave-incorrecta";

    private static int _visitantes;

    private static CancellationToken Cancelacion => TestContext.Current.CancellationToken;

    [Fact]
    public async Task Crear_una_cuenta_abre_la_sesion_y_entrega_una_tarjeta_con_saldo()
    {
        var correo = CorreoNuevo();
        var cliente = CrearVisitante();

        var creacion = await CrearCuentaAsync(cliente, correo);
        var tarjeta = await cliente.GetFromJsonAsync<JsonElement>(RutaTarjeta, Cancelacion);

        Assert.Equal(HttpStatusCode.NoContent, creacion.StatusCode);
        Assert.Equal(correo, await LeerCorreoAsync(cliente));
        Assert.Equal(["ultimosCuatro", "vence", "saldo"], tarjeta.EnumerateObject().Select(campo => campo.Name));
        Assert.Equal(Tarjeta.SaldoInicial, tarjeta.GetProperty("saldo").GetDecimal());
        Assert.Equal(DateTime.UtcNow.AddYears(4).ToString("MM/yy"), tarjeta.GetProperty("vence").GetString());
    }

    [Fact]
    public async Task Sale_y_vuelve_a_entrar_sin_importar_las_mayusculas_del_correo()
    {
        var correo = CorreoNuevo();
        var cliente = CrearVisitante();
        await CrearCuentaAsync(cliente, correo);

        await cliente.EnviarConTokenAsync(HttpMethod.Delete, Sesion);
        var despuesDeSalir = await LeerCorreoAsync(cliente);
        var entrada = await EntrarAsync(cliente, correo.ToUpperInvariant());

        Assert.Null(despuesDeSalir);
        Assert.Equal(HttpStatusCode.NoContent, entrada.StatusCode);
        Assert.Equal(correo, await LeerCorreoAsync(cliente));
    }

    [Fact]
    public async Task Al_salir_deja_de_servir_tambien_una_copia_de_la_cookie()
    {
        var cliente = CrearVisitante();
        var creacion = await CrearCuentaAsync(cliente, CorreoNuevo());
        var copia = CrearVisitante(conCookies: false);
        copia.DefaultRequestHeaders.Add("Cookie", LeerCookie(creacion));

        var antes = await copia.GetAsync(RutaTarjeta, Cancelacion);
        await cliente.EnviarConTokenAsync(HttpMethod.Delete, Sesion);
        var despues = await copia.GetAsync(RutaTarjeta, Cancelacion);

        Assert.Equal(HttpStatusCode.OK, antes.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, despues.StatusCode);
    }

    [Fact]
    public async Task La_cookie_sale_protegida()
    {
        var creacion = await CrearCuentaAsync(CrearVisitante(), CorreoNuevo());

        var cookie = Assert.Single(creacion.Headers.GetValues("Set-Cookie"));
        Assert.StartsWith("__Host-cliente=", cookie);
        Assert.EndsWith("; path=/; secure; samesite=strict; httponly", cookie);
    }

    [Fact]
    public async Task Un_cliente_no_puede_entrar_al_panel_ni_el_personal_a_una_cuenta()
    {
        var correo = CorreoNuevo();
        var cliente = CrearVisitante();
        var creacion = await CrearCuentaAsync(cliente, correo);
        var personal = CrearVisitante();
        await personal.EntrarAsync(ApiConBase.CorreoAdministrador, ApiConBase.Contrasena);

        // Con su sesión, con sus credenciales y con su cookie puesta en el lugar de la del panel.
        var conSesion = await cliente.GetAsync("/api/panel/sesion", Cancelacion);
        var conCredenciales = await CrearVisitante().EntrarAsync(correo, Contrasena);
        var disfrazado = CrearVisitante(conCookies: false);
        disfrazado.DefaultRequestHeaders.Add("Cookie", LeerCookie(creacion).Replace("__Host-cliente", "__Host-panel"));

        Assert.Equal(HttpStatusCode.Unauthorized, conSesion.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, conCredenciales.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await disfrazado.GetAsync("/api/panel/sesion", Cancelacion)).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await personal.GetAsync(RutaTarjeta, Cancelacion)).StatusCode);
        Assert.Null(await LeerCorreoAsync(personal));
        Assert.Equal(HttpStatusCode.Unauthorized,
            (await EntrarAsync(CrearVisitante(), ApiConBase.CorreoAdministrador, ApiConBase.Contrasena)).StatusCode);
    }

    [Fact]
    public async Task Las_dos_sesiones_conviven_en_el_mismo_navegador()
    {
        var correo = CorreoNuevo();
        var navegador = CrearVisitante();
        await navegador.EntrarAsync(ApiConBase.CorreoColaborador, ApiConBase.Contrasena);
        await CrearCuentaAsync(navegador, correo);

        var salidaDelCliente = await navegador.EnviarConTokenAsync(HttpMethod.Delete, Sesion);

        Assert.Equal(HttpStatusCode.NoContent, salidaDelCliente.StatusCode);
        Assert.Null(await LeerCorreoAsync(navegador));
        Assert.Equal(HttpStatusCode.OK, (await navegador.GetAsync("/api/panel/sesion", Cancelacion)).StatusCode);
    }

    [Fact]
    public async Task No_revela_que_un_correo_es_del_personal()
    {
        var creacion = await CrearCuentaAsync(CrearVisitante(), ApiConBase.CorreoAdministrador);

        // Crea una cuenta de cliente aparte: no dice que ese correo ya existe en el panel.
        Assert.Equal(HttpStatusCode.NoContent, creacion.StatusCode);
    }

    [Fact]
    public async Task Un_correo_solo_puede_tener_una_cuenta_aunque_lleguen_dos_a_la_vez()
    {
        var correo = CorreoNuevo();

        var respuestas = await Task.WhenAll(
            CrearCuentaAsync(CrearVisitante(), correo),
            CrearCuentaAsync(CrearVisitante(), correo.ToUpperInvariant()));

        Assert.Equal([HttpStatusCode.NoContent, HttpStatusCode.Conflict], respuestas.Select(r => r.StatusCode).Order());
        using var scope = api.Services.CreateScope();
        var clientes = scope.ServiceProvider.GetRequiredService<CemacoDbContext>().Set<Cliente>();
        Assert.Equal(1, await clientes.CountAsync(c => c.NormalizedUserName == correo.ToUpperInvariant(), Cancelacion));
    }

    [Theory]
    [InlineData("", "", "Escribe el correo.", "Escribe la contraseña.")]
    [InlineData("sin-arroba", "corta", "Escribe un correo como nombre@ejemplo.com.", "La contraseña debe tener entre 12 y 128 caracteres.")]
    [InlineData("a b@prueba.test", "11caracter.", "Escribe un correo como nombre@ejemplo.com.", "La contraseña debe tener entre 12 y 128 caracteres.")]
    [InlineData("a\0@prueba.test", "", "Escribe un correo como nombre@ejemplo.com.", "Escribe la contraseña.")]
    public async Task Valida_los_datos_de_una_cuenta_nueva(
        string correo, string contrasena, string errorDelCorreo, string errorDeLaContrasena)
    {
        var respuesta = await CrearCuentaAsync(CrearVisitante(), correo, contrasena);
        var cuerpo = await respuesta.Content.ReadFromJsonAsync<HttpValidationProblemDetails>(Cancelacion);

        Assert.Equal(HttpStatusCode.BadRequest, respuesta.StatusCode);
        Assert.Equal([errorDelCorreo], cuerpo!.Errors["correo"]);
        Assert.Equal([errorDeLaContrasena], cuerpo.Errors["contrasena"]);
    }

    [Fact]
    public async Task Sin_token_CSRF_no_se_puede_crear_entrar_ni_salir()
    {
        var cliente = CrearVisitante();
        var datos = new { correo = CorreoNuevo(), contrasena = Contrasena };

        var creacion = await cliente.PostAsJsonAsync(Cuenta, datos, Cancelacion);
        await CrearCuentaAsync(cliente, datos.correo);
        var entrada = await cliente.PostAsJsonAsync(Sesion, datos, Cancelacion);
        var salida = await cliente.DeleteAsync(Sesion, Cancelacion);
        var revelacion = await cliente.PostAsJsonAsync(RutaDatos, new { contrasena = Contrasena }, Cancelacion);

        Assert.All([creacion, entrada, salida, revelacion],
            respuesta => Assert.Equal(HttpStatusCode.BadRequest, respuesta.StatusCode));
        Assert.Equal(datos.correo, await LeerCorreoAsync(cliente));
    }

    [Fact]
    public async Task Muestra_los_datos_completos_solo_con_la_contrasena_del_dueno()
    {
        var cliente = CrearVisitante();
        await CrearCuentaAsync(cliente, CorreoNuevo());
        var resumen = await cliente.GetFromJsonAsync<JsonElement>(RutaTarjeta, Cancelacion);

        var sinSesion = await CrearVisitante().EnviarConTokenAsync(HttpMethod.Post, RutaDatos, new { contrasena = Contrasena });
        var incorrecta = await cliente.EnviarConTokenAsync(HttpMethod.Post, RutaDatos, new { contrasena = ContrasenaIncorrecta });
        var correcta = await cliente.EnviarConTokenAsync(HttpMethod.Post, RutaDatos, new { contrasena = Contrasena });
        var datos = await correcta.Content.ReadFromJsonAsync<JsonElement>(Cancelacion);
        var numero = datos.GetProperty("numero").GetString()!;

        Assert.Equal(HttpStatusCode.Unauthorized, sinSesion.StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, incorrecta.StatusCode);
        Assert.Equal(HttpStatusCode.OK, correcta.StatusCode);
        Assert.True(correcta.Headers.CacheControl!.NoStore);
        Assert.Matches("^[0-9]{16}$", numero);
        Assert.Matches("^[0-9]{3}$", datos.GetProperty("cvv").GetString());
        Assert.EndsWith(resumen.GetProperty("ultimosCuatro").GetString()!, numero);
    }

    [Fact]
    public async Task Fallar_la_contrasena_de_la_tarjeta_tambien_bloquea_la_cuenta()
    {
        var cliente = CrearVisitante();
        var correo = CorreoNuevo();
        await CrearCuentaAsync(cliente, correo);

        for (var intento = 0; intento < 5; intento++)
        {
            await cliente.EnviarConTokenAsync(HttpMethod.Post, RutaDatos, new { contrasena = ContrasenaIncorrecta });
        }

        var correcta = await cliente.EnviarConTokenAsync(HttpMethod.Post, RutaDatos, new { contrasena = Contrasena });
        Assert.Equal(HttpStatusCode.Forbidden, correcta.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await EntrarAsync(CrearVisitante(), correo)).StatusCode);
    }

    [Fact]
    public async Task En_la_base_no_quedan_el_numero_ni_el_CVV()
    {
        var cliente = CrearVisitante();
        var correo = CorreoNuevo();
        await CrearCuentaAsync(cliente, correo);
        var respuesta = await cliente.EnviarConTokenAsync(HttpMethod.Post, RutaDatos, new { contrasena = Contrasena });
        var datos = await respuesta.Content.ReadFromJsonAsync<JsonElement>(Cancelacion);

        using var scope = api.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<CemacoDbContext>();
        var columnas = db.Model.FindEntityType(typeof(Tarjeta))!.GetProperties().Select(propiedad => propiedad.Name);
        var guardada = await db.Set<Cliente>().Where(c => c.Email == correo).Select(c => c.Tarjeta!).SingleAsync(Cancelacion);

        Assert.Equal(["ClienteId", "NumeroCifrado", "Saldo", "UltimosCuatro", "Vence"], columnas.Order());
        Assert.DoesNotContain(datos.GetProperty("numero").GetString()!, System.Text.Encoding.ASCII.GetString(guardada.NumeroCifrado));
    }

    [Fact]
    public async Task Limita_los_intentos_de_cada_visitante()
    {
        var visitante = CrearVisitante();

        for (var intento = 0; intento < 10; intento++)
        {
            Assert.Equal(HttpStatusCode.Unauthorized, (await EntrarAsync(visitante, CorreoNuevo())).StatusCode);
        }

        // Crear cuentas comparte el mismo límite.
        Assert.Equal(HttpStatusCode.TooManyRequests, (await CrearCuentaAsync(visitante, CorreoNuevo())).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await EntrarAsync(CrearVisitante(), CorreoNuevo())).StatusCode);
    }

    private static string CorreoNuevo() => $"o'{Guid.NewGuid():N}@prueba.test";

    /// <summary>Cada uno con su dirección, para que el límite de una prueba no afecte a las demás.</summary>
    private HttpClient CrearVisitante(bool conCookies = true)
    {
        var cliente = api.CreateClient(new()
        {
            BaseAddress = new Uri("https://localhost"),
            AllowAutoRedirect = false,
            HandleCookies = conCookies,
        });
        var numero = Interlocked.Increment(ref _visitantes);
        cliente.DefaultRequestHeaders.Add("X-Forwarded-For", $"198.51.{numero / 256}.{numero % 256}");
        return cliente;
    }

    private static Task<HttpResponseMessage> CrearCuentaAsync(
        HttpClient cliente, string correo, string contrasena = Contrasena) =>
        cliente.EnviarConTokenAsync(HttpMethod.Post, Cuenta, new { correo, contrasena });

    private static Task<HttpResponseMessage> EntrarAsync(
        HttpClient cliente, string correo, string contrasena = Contrasena) =>
        cliente.EnviarConTokenAsync(HttpMethod.Post, Sesion, new { correo, contrasena });

    private static async Task<string?> LeerCorreoAsync(HttpClient cliente) =>
        (await cliente.GetFromJsonAsync<JsonElement>(Sesion, Cancelacion)).GetProperty("correo").GetString();

    private static string LeerCookie(HttpResponseMessage respuesta) =>
        respuesta.Headers.GetValues("Set-Cookie").Single().Split(';')[0];
}
