using System.Net;
using System.Net.Http.Json;
using Cemaco.Domain;
using Cemaco.Infrastructure;
using Cemaco.Infrastructure.Usuarios;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.Routing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace Cemaco.Tests;

[Collection<ColeccionConBase>]
public class SesionTests(ApiConBase api)
{
    private const string Sesion = "/api/panel/sesion";
    private const string ContrasenaIncorrecta = "clave-incorrecta";

    private static CancellationToken Cancelacion => TestContext.Current.CancellationToken;

    [Theory]
    [InlineData(ApiConBase.CorreoAdministrador, "Administrador")]
    [InlineData(ApiConBase.CorreoColaborador, "Colaborador")]
    public async Task Con_credenciales_correctas_entra_con_su_rol(string correo, string rol)
    {
        var cliente = CrearCliente(api);

        var entrada = await EntrarAsync(cliente, correo, ApiConBase.Contrasena);
        var sesion = await cliente.GetFromJsonAsync<Dictionary<string, string>>(Sesion, Cancelacion);

        Assert.Equal(HttpStatusCode.NoContent, entrada.StatusCode);
        Assert.Equal(new() { ["correo"] = correo, ["rol"] = rol }, sesion);
    }

    [Theory]
    [InlineData(Sesion)]
    [InlineData("/api/no-existe")]
    public async Task Sin_sesion_responde_401_como_ProblemDetails_y_no_redirige(string ruta)
    {
        var respuesta = await CrearCliente(api).GetAsync(ruta, Cancelacion);

        Assert.Equal(HttpStatusCode.Unauthorized, respuesta.StatusCode);
        Assert.Equal("application/problem+json", respuesta.Content.Headers.ContentType?.MediaType);
        Assert.Null(respuesta.Headers.Location);
    }

    [Fact]
    public void Solo_estos_endpoints_son_publicos()
    {
        var publicos = api.Services.GetRequiredService<EndpointDataSource>().Endpoints
            .Where(endpoint => endpoint.Metadata.GetMetadata<IAllowAnonymous>() is not null)
            .Select(endpoint => endpoint.DisplayName!.Split(" =>")[0])
            .Order();

        Assert.Equal(
            ["Health checks", "Health checks", "HTTP: GET /api/panel/csrf", "HTTP: POST /api/panel/sesion"],
            publicos);
    }

    [Fact]
    public async Task El_rechazo_es_igual_si_el_correo_no_existe_la_contrasena_falla_o_la_cuenta_esta_bloqueada()
    {
        var bloqueada = await CrearUsuarioAsync(usuario => usuario.LockoutEnd = DateTimeOffset.UtcNow.AddMinutes(5));
        var cliente = CrearCliente(api);

        var rechazos = new[]
        {
            await LeerRechazoAsync(await EntrarAsync(cliente, "nadie@prueba.test", ApiConBase.Contrasena)),
            await LeerRechazoAsync(await EntrarAsync(cliente, await CrearUsuarioAsync(), ContrasenaIncorrecta)),
            await LeerRechazoAsync(await EntrarAsync(cliente, bloqueada, ApiConBase.Contrasena)),
        };

        Assert.Equal(HttpStatusCode.Unauthorized, rechazos[0].Codigo);
        Assert.Single(rechazos.Distinct());
    }

    [Fact]
    public async Task Si_el_correo_no_existe_o_la_cuenta_esta_bloqueada_hace_el_mismo_trabajo()
    {
        var bloqueada = await CrearUsuarioAsync(usuario => usuario.LockoutEnd = DateTimeOffset.UtcNow.AddMinutes(5));
        var hasher = new HasherQueCuenta();
        using var apiConHasher = api.WithWebHostBuilder(builder => builder
            .ConfigureTestServices(services => services.AddSingleton<IPasswordHasher<Usuario>>(hasher)));
        var cliente = CrearCliente(apiConHasher);

        await EntrarAsync(cliente, "nadie@prueba.test", ContrasenaIncorrecta);
        await EntrarAsync(cliente, bloqueada, ContrasenaIncorrecta);
        await EntrarAsync(cliente, ApiConBase.CorreoColaborador, ContrasenaIncorrecta);

        Assert.Equal(3, hasher.Llamadas);
    }

    [Fact]
    public async Task Tras_cinco_fallos_simultaneos_bloquea_la_cuenta_hasta_que_pasa_el_tiempo()
    {
        var correo = await CrearUsuarioAsync();

        await Task.WhenAll(Enumerable.Range(0, 5)
            .Select(_ => EntrarAsync(CrearCliente(api), correo, ContrasenaIncorrecta)));
        var bloqueada = await EntrarAsync(CrearCliente(api), correo, ApiConBase.Contrasena);

        using var scope = api.Services.CreateScope();
        var usuarios = scope.ServiceProvider.GetRequiredService<CemacoDbContext>().Users;
        var fin = await usuarios.Where(u => u.Email == correo).Select(u => u.LockoutEnd).SingleAsync(Cancelacion);
        await usuarios.Where(u => u.Email == correo).ExecuteUpdateAsync(
            cambio => cambio.SetProperty(u => u.LockoutEnd, DateTimeOffset.UtcNow.AddSeconds(-1)), Cancelacion);
        var despues = await EntrarAsync(CrearCliente(api), correo, ApiConBase.Contrasena);

        Assert.Equal(HttpStatusCode.Unauthorized, bloqueada.StatusCode);
        Assert.InRange(fin!.Value, DateTimeOffset.UtcNow.AddMinutes(4), DateTimeOffset.UtcNow.AddMinutes(5));
        Assert.Equal(HttpStatusCode.NoContent, despues.StatusCode);
    }

    [Fact]
    public async Task Sin_token_CSRF_no_se_puede_entrar_ni_salir()
    {
        var cliente = CrearCliente(api);

        var entrada = await cliente.PostAsJsonAsync(
            Sesion, new { Correo = ApiConBase.CorreoColaborador, ApiConBase.Contrasena }, Cancelacion);
        await EntrarAsync(cliente, ApiConBase.CorreoColaborador, ApiConBase.Contrasena);
        var salida = await cliente.DeleteAsync(Sesion, Cancelacion);

        Assert.Equal(HttpStatusCode.BadRequest, entrada.StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, salida.StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await cliente.GetAsync(Sesion, Cancelacion)).StatusCode);
    }

    [Fact]
    public async Task Al_salir_deja_de_servir_tambien_una_copia_de_la_cookie()
    {
        var cliente = CrearCliente(api);
        var entrada = await EntrarAsync(cliente, ApiConBase.CorreoColaborador, ApiConBase.Contrasena);
        var antes = await LeerSesionConCookieAsync(api, LeerCookie(entrada));

        var salida = await EnviarAsync(cliente, HttpMethod.Delete);

        Assert.Equal(HttpStatusCode.OK, antes);
        Assert.Equal(HttpStatusCode.NoContent, salida.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await cliente.GetAsync(Sesion, Cancelacion)).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, await LeerSesionConCookieAsync(api, LeerCookie(entrada)));
    }

    [Fact]
    public async Task La_sesion_sobrevive_a_un_reinicio_de_la_API()
    {
        var entrada = await EntrarAsync(CrearCliente(api), ApiConBase.CorreoColaborador, ApiConBase.Contrasena);

        using var apiReiniciada = api.WithWebHostBuilder(_ => { });
        using var scope = api.Services.CreateScope();
        var llaves = scope.ServiceProvider.GetRequiredService<CemacoDbContext>().DataProtectionKeys;

        Assert.Equal(HttpStatusCode.OK, await LeerSesionConCookieAsync(apiReiniciada, LeerCookie(entrada)));
        // Fuera de un contenedor, las llaves por defecto quedan en el disco y la sesión también sobreviviría.
        Assert.NotEmpty(await llaves.ToListAsync(Cancelacion));
    }

    [Fact]
    public async Task La_sesion_vence_a_las_ocho_horas_aunque_se_use()
    {
        var reloj = new RelojDePrueba();
        using var apiConReloj = api.WithWebHostBuilder(builder => builder
            .ConfigureTestServices(services => services.AddSingleton<TimeProvider>(reloj)));
        var cliente = CrearCliente(apiConReloj);
        await EntrarAsync(cliente, ApiConBase.CorreoColaborador, ApiConBase.Contrasena);

        reloj.Adelanto = TimeSpan.FromHours(7.9);
        var antes = await cliente.GetAsync(Sesion, Cancelacion);
        reloj.Adelanto = TimeSpan.FromHours(8.1);
        var despues = await cliente.GetAsync(Sesion, Cancelacion);

        Assert.Equal(HttpStatusCode.OK, antes.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, despues.StatusCode);
    }

    [Fact]
    public async Task Las_cookies_salen_protegidas_aunque_la_API_reciba_HTTP()
    {
        // Next.js habla con la API por HTTP dentro de la red de Docker.
        var cliente = api.CreateClient(new() { BaseAddress = new Uri("http://localhost"), HandleCookies = false });
        var csrf = await cliente.GetAsync("/api/panel/csrf", Cancelacion);
        var entrada = await EntrarAsync(CrearCliente(api), ApiConBase.CorreoColaborador, ApiConBase.Contrasena);

        var cookies = csrf.Headers.GetValues("Set-Cookie").Concat(entrada.Headers.GetValues("Set-Cookie")).ToList();

        Assert.Equal(["__Host-csrf", "__Host-panel"], cookies.Select(cookie => cookie.Split('=')[0]));
        Assert.All(cookies, cookie => Assert.EndsWith("; path=/; secure; samesite=strict; httponly", cookie));
    }

    [Theory]
    [InlineData("", "", "Escribe el correo.", "Escribe la contraseña.")]
    [InlineData(null, null, "Escribe el correo.", "Escribe la contraseña.")]
    [InlineData("a\0@prueba.test", "", "El correo no es válido.", "Escribe la contraseña.")]
    [InlineData("largo", "largo", "El correo es demasiado largo.", "La contraseña es demasiado larga.")]
    public async Task Valida_las_credenciales_antes_de_usarlas(
        string? correo, string? contrasena, string errorDelCorreo, string errorDeLaContrasena)
    {
        var respuesta = await EntrarAsync(
            CrearCliente(api),
            correo == "largo" ? new string('a', 257) : correo,
            contrasena == "largo" ? new string('a', Usuario.ContrasenaMaxima + 1) : contrasena);
        var cuerpo = await respuesta.Content.ReadFromJsonAsync<HttpValidationProblemDetails>(Cancelacion);

        Assert.Equal(HttpStatusCode.BadRequest, respuesta.StatusCode);
        Assert.Equal([errorDelCorreo, errorDeLaContrasena], cuerpo!.Errors.Values.SelectMany(errores => errores));
    }

    // Con HTTPS, porque el cliente de pruebas no devuelve las cookies Secure por HTTP.
    private static HttpClient CrearCliente(WebApplicationFactory<Program> fabrica) =>
        fabrica.CreateClient(new() { BaseAddress = new Uri("https://localhost"), AllowAutoRedirect = false });

    private static Task<HttpResponseMessage> EntrarAsync(HttpClient cliente, string? correo, string? contrasena) =>
        EnviarAsync(cliente, HttpMethod.Post, new { correo, contrasena });

    private static async Task<HttpResponseMessage> EnviarAsync(HttpClient cliente, HttpMethod metodo, object? cuerpo = null)
    {
        var csrf = await cliente.GetFromJsonAsync<Dictionary<string, string>>("/api/panel/csrf", Cancelacion);
        var peticion = new HttpRequestMessage(metodo, Sesion)
        {
            Content = cuerpo is null ? null : JsonContent.Create(cuerpo),
            Headers = { { "RequestVerificationToken", csrf!["token"] } },
        };

        return await cliente.SendAsync(peticion, Cancelacion);
    }

    private static async Task<(HttpStatusCode Codigo, string? Detalle)> LeerRechazoAsync(HttpResponseMessage respuesta)
    {
        var problema = await respuesta.Content.ReadFromJsonAsync<ProblemDetails>(Cancelacion);
        return (respuesta.StatusCode, problema!.Detail);
    }

    private static string LeerCookie(HttpResponseMessage entrada) =>
        entrada.Headers.GetValues("Set-Cookie").Single().Split(';')[0];

    private static async Task<HttpStatusCode> LeerSesionConCookieAsync(WebApplicationFactory<Program> fabrica, string cookie)
    {
        var cliente = fabrica.CreateClient(new() { HandleCookies = false });
        cliente.DefaultRequestHeaders.Add("Cookie", cookie);
        return (await cliente.GetAsync(Sesion, Cancelacion)).StatusCode;
    }

    /// <summary>Una cuenta nueva, para que bloquearla no afecte a las demás pruebas.</summary>
    private async Task<string> CrearUsuarioAsync(Action<Usuario>? preparar = null)
    {
        // Con apóstrofo, porque es válido en un correo y la configuración normal de Identity lo rechaza.
        var correo = $"o'{Guid.NewGuid():N}@prueba.test";
        var usuario = new Usuario { Rol = Rol.Colaborador, UserName = correo, Email = correo };
        preparar?.Invoke(usuario);

        using var scope = api.Services.CreateScope();
        var usuarios = scope.ServiceProvider.GetRequiredService<UserManager<Usuario>>();
        usuario.PasswordHash = usuarios.PasswordHasher.HashPassword(usuario, ApiConBase.Contrasena);
        Assert.True((await usuarios.CreateAsync(usuario)).Succeeded);
        return correo;
    }

    private sealed class RelojDePrueba : TimeProvider
    {
        public TimeSpan Adelanto { get; set; }

        public override DateTimeOffset GetUtcNow() => base.GetUtcNow() + Adelanto;
    }

    private sealed class HasherQueCuenta : PasswordHasher<Usuario>
    {
        public int Llamadas { get; private set; }

        public override string HashPassword(Usuario user, string password)
        {
            Llamadas++;
            return base.HashPassword(user, password);
        }

        public override PasswordVerificationResult VerifyHashedPassword(
            Usuario user, string hashedPassword, string providedPassword)
        {
            Llamadas++;
            return base.VerifyHashedPassword(user, hashedPassword, providedPassword);
        }
    }
}
