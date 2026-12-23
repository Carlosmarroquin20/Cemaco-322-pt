using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Cemaco.Application.Usuarios;
using Cemaco.Domain;
using Cemaco.Infrastructure;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace Cemaco.Tests;

[Collection<ColeccionConBase>]
public class UsuariosTests(ApiConBase api)
{
    private const string Usuarios = "/api/panel/usuarios";
    private const string Sesion = "/api/panel/sesion";
    private const string RutaContrasena = "/api/panel/contrasena";
    private const string Inicial = "clave-inicial-de-prueba";
    private const string Nueva = "clave-nueva-de-prueba";

    private static CancellationToken Cancelacion => TestContext.Current.CancellationToken;

    [Fact]
    public async Task El_administrador_crea_un_colaborador_que_ya_puede_entrar()
    {
        var administrador = await EntrarComoAsync(ApiConBase.CorreoAdministrador, ApiConBase.Contrasena);

        var usuario = await CrearAsync(administrador);
        var colaborador = await EntrarComoAsync(usuario.Correo, Inicial);
        var sesion = await colaborador.GetFromJsonAsync<Dictionary<string, string>>(Sesion, Cancelacion);
        var lista = await administrador.GetFromJsonAsync<List<UsuarioDelPanel>>(Usuarios, Cancelacion);
        var enJson = (await administrador.GetFromJsonAsync<JsonElement>(Usuarios, Cancelacion)).EnumerateArray()
            .Single(otro => Leer(otro, "correo") == usuario.Correo);

        // Como texto: es lo que compara el panel para saber a quién se puede suspender.
        Assert.Equal(nameof(Rol.Colaborador), enJson.GetProperty("rol").ToString());
        Assert.Equal((Rol.Colaborador, false), (usuario.Rol, usuario.Suspendido));
        Assert.Equal(nameof(Rol.Colaborador), sesion!["rol"]);
        Assert.Contains(usuario, lista!);
        Assert.Equal(Rol.Administrador, lista![0].Rol);
    }

    [Fact]
    public async Task Pedir_otro_rol_no_crea_un_administrador()
    {
        var administrador = await EntrarComoAsync(ApiConBase.CorreoAdministrador, ApiConBase.Contrasena);

        var creacion = await administrador.EnviarConTokenAsync(HttpMethod.Post, Usuarios, new
        {
            correo = CorreoNuevo(),
            contrasena = Inicial,
            rol = nameof(Rol.Administrador),
        });

        Assert.Equal(Rol.Colaborador, (await creacion.Content.ReadFromJsonAsync<UsuarioDelPanel>(Cancelacion))!.Rol);
    }

    [Fact]
    public async Task Dos_usuarios_no_comparten_correo_aunque_se_creen_a_la_vez()
    {
        var administrador = await EntrarComoAsync(ApiConBase.CorreoAdministrador, ApiConBase.Contrasena);
        var correo = CorreoNuevo();

        var creaciones = await Task.WhenAll(Enumerable.Range(0, 4).Select(_ =>
            administrador.EnviarConTokenAsync(HttpMethod.Post, Usuarios, new { correo, contrasena = Inicial })));
        var despues = await administrador.EnviarConTokenAsync(
            HttpMethod.Post, Usuarios, new { correo = correo.ToUpperInvariant(), contrasena = Inicial });

        Assert.Single(creaciones, creacion => creacion.StatusCode == HttpStatusCode.OK);
        Assert.Equal(3, creaciones.Count(creacion => creacion.StatusCode == HttpStatusCode.Conflict));
        Assert.Equal("Ya existe un usuario con ese correo.", await LeerDetalleAsync(despues));
    }

    [Theory]
    [InlineData("sin-arroba", Inicial, "Escribe un correo como nombre@ejemplo.com.")]
    [InlineData("a@prueba.test", "corta", "La contraseña debe tener entre 12 y 128 caracteres.")]
    public async Task Valida_los_datos_del_colaborador(string correo, string contrasena, string error)
    {
        var administrador = await EntrarComoAsync(ApiConBase.CorreoAdministrador, ApiConBase.Contrasena);

        var creacion = await administrador.EnviarConTokenAsync(HttpMethod.Post, Usuarios, new { correo, contrasena });
        var problema = await creacion.Content.ReadFromJsonAsync<ValidationProblemDetails>(Cancelacion);

        Assert.Equal(HttpStatusCode.BadRequest, creacion.StatusCode);
        Assert.Equal([error], problema!.Errors.Values.SelectMany(errores => errores));
    }

    [Fact]
    public async Task Un_colaborador_no_ve_ni_administra_usuarios()
    {
        var administrador = await EntrarComoAsync(ApiConBase.CorreoAdministrador, ApiConBase.Contrasena);
        var otro = await CrearAsync(administrador);
        var colaborador = await EntrarComoAsync(ApiConBase.CorreoColaborador, ApiConBase.Contrasena);

        HttpResponseMessage[] respuestas =
        [
            await colaborador.GetAsync(Usuarios, Cancelacion),
            await colaborador.EnviarConTokenAsync(
                HttpMethod.Post, Usuarios, new { correo = CorreoNuevo(), contrasena = Inicial }),
            await colaborador.EnviarConTokenAsync(HttpMethod.Put, Suspension(otro.Id)),
            await colaborador.EnviarConTokenAsync(HttpMethod.Delete, Suspension(otro.Id)),
        ];

        Assert.All(respuestas, respuesta => Assert.Equal(HttpStatusCode.Forbidden, respuesta.StatusCode));
    }

    [Fact]
    public async Task Suspender_cierra_la_sesion_abierta_e_impide_entrar_hasta_reactivar()
    {
        var administrador = await EntrarComoAsync(ApiConBase.CorreoAdministrador, ApiConBase.Contrasena);
        var usuario = await CrearAsync(administrador);
        var colaborador = await EntrarComoAsync(usuario.Correo, Inicial);

        var suspendido = await administrador.EnviarConTokenAsync(HttpMethod.Put, Suspension(usuario.Id));
        var conSesion = await colaborador.GetAsync(Sesion, Cancelacion);
        var entrada = await api.CrearClienteDelPanel().EntrarAsync(usuario.Correo, Inicial);
        var desconocido = await api.CrearClienteDelPanel().EntrarAsync(CorreoNuevo(), Inicial);
        var enLista = await BuscarAsync(administrador, usuario.Id);
        await administrador.EnviarConTokenAsync(HttpMethod.Delete, Suspension(usuario.Id));
        var sesionVieja = await colaborador.GetAsync(Sesion, Cancelacion);
        var reactivado = await api.CrearClienteDelPanel().EntrarAsync(usuario.Correo, Inicial);

        Assert.True((await suspendido.Content.ReadFromJsonAsync<UsuarioDelPanel>(Cancelacion))!.Suspendido);
        Assert.True(enLista.Suspendido);
        Assert.Equal(HttpStatusCode.Unauthorized, conSesion.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, entrada.StatusCode);
        // El mensaje no revela que la cuenta existe y está suspendida.
        Assert.Equal(await LeerDetalleAsync(desconocido), await LeerDetalleAsync(entrada));
        Assert.Equal(HttpStatusCode.Unauthorized, sesionVieja.StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, reactivado.StatusCode);
        Assert.False((await BuscarAsync(administrador, usuario.Id)).Suspendido);
    }

    [Fact]
    public async Task Fallar_la_contrasena_de_una_cuenta_suspendida_no_acorta_la_suspension()
    {
        var administrador = await EntrarComoAsync(ApiConBase.CorreoAdministrador, ApiConBase.Contrasena);
        var usuario = await CrearAsync(administrador);
        await administrador.EnviarConTokenAsync(HttpMethod.Put, Suspension(usuario.Id));

        for (var i = 0; i < 6; i++)
        {
            await api.CrearClienteDelPanel().EntrarAsync(usuario.Correo, "clave-incorrecta");
        }

        Assert.True((await BuscarAsync(administrador, usuario.Id)).Suspendido);
    }

    [Fact]
    public async Task Un_bloqueo_por_intentos_fallidos_no_aparece_como_suspension()
    {
        var administrador = await EntrarComoAsync(ApiConBase.CorreoAdministrador, ApiConBase.Contrasena);
        var usuario = await CrearAsync(administrador);

        for (var i = 0; i < 5; i++)
        {
            await api.CrearClienteDelPanel().EntrarAsync(usuario.Correo, "clave-incorrecta");
        }

        Assert.False((await BuscarAsync(administrador, usuario.Id)).Suspendido);
    }

    [Fact]
    public async Task Un_administrador_no_se_puede_suspender_ni_a_si_mismo()
    {
        var administrador = await EntrarComoAsync(ApiConBase.CorreoAdministrador, ApiConBase.Contrasena);
        var propio = (await administrador.GetFromJsonAsync<List<UsuarioDelPanel>>(Usuarios, Cancelacion))!
            .Single(usuario => usuario.Correo == ApiConBase.CorreoAdministrador);

        var respuesta = await administrador.EnviarConTokenAsync(HttpMethod.Put, Suspension(propio.Id));

        Assert.Equal(HttpStatusCode.Conflict, respuesta.StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await administrador.GetAsync(Sesion, Cancelacion)).StatusCode);
    }

    [Fact]
    public async Task Suspender_a_quien_no_existe_responde_404()
    {
        var administrador = await EntrarComoAsync(ApiConBase.CorreoAdministrador, ApiConBase.Contrasena);

        var respuesta = await administrador.EnviarConTokenAsync(HttpMethod.Put, Suspension(Guid.NewGuid()));

        Assert.Equal(HttpStatusCode.NotFound, respuesta.StatusCode);
    }

    [Fact]
    public async Task El_historial_guarda_quien_lo_creo_suspendio_y_reactivo_sin_repetir()
    {
        var administrador = await EntrarComoAsync(ApiConBase.CorreoAdministrador, ApiConBase.Contrasena);
        // El correo más largo que se acepta: también tiene que caber en el historial.
        var usuario = await CrearAsync(administrador, CorreoNuevo().PadLeft(256, 'a'));

        await administrador.EnviarConTokenAsync(HttpMethod.Put, Suspension(usuario.Id));
        await administrador.EnviarConTokenAsync(HttpMethod.Put, Suspension(usuario.Id));
        await administrador.EnviarConTokenAsync(HttpMethod.Delete, Suspension(usuario.Id));

        var historial = await administrador.GetFromJsonAsync<JsonElement>(
            $"/api/panel/historial?elemento={usuario.Id}", Cancelacion);
        var cambios = historial.GetProperty("elementos").EnumerateArray().ToList();
        Assert.Equal(["Reactivar", "Suspender", "Crear"], cambios.Select(cambio => Leer(cambio, "accion")));
        Assert.All(cambios, cambio => Assert.Equal(
            (ApiConBase.CorreoAdministrador, "Usuario", usuario.Correo),
            (Leer(cambio, "responsable"), Leer(cambio, "elemento"), Leer(cambio, "nombre"))));
        Assert.DoesNotContain(Inicial, historial.GetRawText());
    }

    [Fact]
    public async Task Cambiar_la_contrasena_cierra_las_demas_sesiones_y_conserva_la_actual()
    {
        var administrador = await EntrarComoAsync(ApiConBase.CorreoAdministrador, ApiConBase.Contrasena);
        var usuario = await CrearAsync(administrador);
        var aqui = await EntrarComoAsync(usuario.Correo, Inicial);
        var enOtroEquipo = await EntrarComoAsync(usuario.Correo, Inicial);

        var cambio = await aqui.EnviarConTokenAsync(
            HttpMethod.Put, RutaContrasena, new { actual = Inicial, nueva = Nueva });

        Assert.Equal(HttpStatusCode.NoContent, cambio.StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await aqui.GetAsync(Sesion, Cancelacion)).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await enOtroEquipo.GetAsync(Sesion, Cancelacion)).StatusCode);
        Assert.Equal(
            HttpStatusCode.Unauthorized, (await api.CrearClienteDelPanel().EntrarAsync(usuario.Correo, Inicial)).StatusCode);
        Assert.Equal(
            HttpStatusCode.NoContent, (await api.CrearClienteDelPanel().EntrarAsync(usuario.Correo, Nueva)).StatusCode);
    }

    [Fact]
    public async Task Sin_la_contrasena_actual_no_se_cambia_y_los_fallos_bloquean_la_cuenta()
    {
        var administrador = await EntrarComoAsync(ApiConBase.CorreoAdministrador, ApiConBase.Contrasena);
        var usuario = await CrearAsync(administrador);
        var colaborador = await EntrarComoAsync(usuario.Correo, Inicial);

        for (var i = 0; i < 5; i++)
        {
            var fallo = await colaborador.EnviarConTokenAsync(
                HttpMethod.Put, RutaContrasena, new { actual = "clave-incorrecta", nueva = Nueva });
            Assert.Equal(HttpStatusCode.Forbidden, fallo.StatusCode);
        }

        var yaBloqueada = await colaborador.EnviarConTokenAsync(
            HttpMethod.Put, RutaContrasena, new { actual = Inicial, nueva = Nueva });

        Assert.Equal(HttpStatusCode.Forbidden, yaBloqueada.StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await colaborador.GetAsync(Sesion, Cancelacion)).StatusCode);
    }

    [Fact]
    public async Task La_contrasena_nueva_tambien_se_valida_y_no_se_cambia_sin_sesion_ni_token()
    {
        var administrador = await EntrarComoAsync(ApiConBase.CorreoAdministrador, ApiConBase.Contrasena);
        var colaborador = await EntrarComoAsync((await CrearAsync(administrador)).Correo, Inicial);

        var corta = await colaborador.EnviarConTokenAsync(
            HttpMethod.Put, RutaContrasena, new { actual = Inicial, nueva = "corta" });
        var sinToken = await colaborador.PutAsJsonAsync(
            RutaContrasena, new { actual = Inicial, nueva = Nueva }, Cancelacion);
        var sinSesion = await api.CrearClienteDelPanel().EnviarConTokenAsync(
            HttpMethod.Put, RutaContrasena, new { actual = Inicial, nueva = Nueva });

        Assert.Equal(HttpStatusCode.BadRequest, corta.StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, sinToken.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, sinSesion.StatusCode);
    }

    [Fact]
    public async Task La_contrasena_se_guarda_cifrada_con_el_mismo_metodo_que_las_demas()
    {
        var administrador = await EntrarComoAsync(ApiConBase.CorreoAdministrador, ApiConBase.Contrasena);
        var usuario = await CrearAsync(administrador);

        using var scope = api.Services.CreateScope();
        var cuenta = await scope.ServiceProvider.GetRequiredService<CemacoDbContext>().Users
            .SingleAsync(otro => otro.Id == usuario.Id, Cancelacion);

        // El formato de Identity guarda las repeticiones en los bytes 5 a 8.
        var repeticiones = Convert.FromBase64String(cuenta.PasswordHash!).AsSpan(5, 4);
        Assert.Equal(220_000u, System.Buffers.Binary.BinaryPrimitives.ReadUInt32BigEndian(repeticiones));
        Assert.True(cuenta.LockoutEnabled);
    }

    private static string CorreoNuevo() => $"{Guid.NewGuid():N}@prueba.test";

    private static string Suspension(Guid id) => $"{Usuarios}/{id}/suspension";

    private static string Leer(JsonElement elemento, string campo) => elemento.GetProperty(campo).GetString()!;

    private static async Task<string?> LeerDetalleAsync(HttpResponseMessage respuesta) =>
        (await respuesta.Content.ReadFromJsonAsync<ProblemDetails>(Cancelacion))!.Detail;

    private async Task<HttpClient> EntrarComoAsync(string correo, string contrasena)
    {
        var cliente = api.CrearClienteDelPanel();
        (await cliente.EntrarAsync(correo, contrasena)).EnsureSuccessStatusCode();
        return cliente;
    }

    private static async Task<UsuarioDelPanel> CrearAsync(HttpClient administrador, string? correo = null)
    {
        var creacion = await administrador.EnviarConTokenAsync(
            HttpMethod.Post, Usuarios, new { correo = correo ?? CorreoNuevo(), contrasena = Inicial });
        return (await creacion.EnsureSuccessStatusCode().Content.ReadFromJsonAsync<UsuarioDelPanel>(Cancelacion))!;
    }

    private static async Task<UsuarioDelPanel> BuscarAsync(HttpClient administrador, Guid id) =>
        (await administrador.GetFromJsonAsync<List<UsuarioDelPanel>>(Usuarios, Cancelacion))!
            .Single(usuario => usuario.Id == id);
}
