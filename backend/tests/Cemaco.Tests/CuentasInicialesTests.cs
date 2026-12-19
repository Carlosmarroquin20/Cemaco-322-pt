using Cemaco.Domain;
using Cemaco.Infrastructure;
using Cemaco.Infrastructure.Usuarios;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace Cemaco.Tests;

[Collection<ColeccionConBase>]
public class CuentasInicialesTests(ApiConBase api)
{
    [Theory]
    [InlineData(ApiConBase.CorreoAdministrador, Rol.Administrador)]
    [InlineData(ApiConBase.CorreoColaborador, Rol.Colaborador)]
    public async Task Crea_cada_cuenta_con_su_rol_y_su_contrasena(string correo, Rol rol)
    {
        using var scope = api.Services.CreateScope();
        var usuarios = scope.ServiceProvider.GetRequiredService<UserManager<Usuario>>();

        var usuario = await usuarios.FindByEmailAsync(correo);

        Assert.NotNull(usuario);
        Assert.Equal(rol, usuario.Rol);
        Assert.True(await usuarios.CheckPasswordAsync(usuario, ApiConBase.Contrasena));
    }

    [Fact]
    public async Task Guarda_las_contrasenas_con_las_repeticiones_que_recomienda_OWASP()
    {
        using var scope = api.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<CemacoDbContext>();

        var hash = await db.Users.Where(usuario => usuario.Email == ApiConBase.CorreoAdministrador)
            .Select(usuario => usuario.PasswordHash!).SingleAsync(TestContext.Current.CancellationToken);

        // Formato de Identity v3: 1 byte de versión, 4 del algoritmo y 4 de las repeticiones.
        var repeticiones = System.Buffers.Binary.BinaryPrimitives.ReadInt32BigEndian(Convert.FromBase64String(hash).AsSpan(5));
        Assert.Equal(220_000, repeticiones);
    }

    [Theory]
    [InlineData("", "clave-solo-de-prueba", "CuentasIniciales__Administrador__Correo")]
    [InlineData("no-es-un-correo", "clave-solo-de-prueba", "CuentasIniciales__Administrador__Correo")]
    [InlineData("admin@prueba.test", "", "CuentasIniciales__Administrador__Contrasena")]
    [InlineData("admin@prueba.test", "11caracter.", "CuentasIniciales__Administrador__Contrasena")]
    [InlineData("admin@prueba.test", "larga", "CuentasIniciales__Administrador__Contrasena")]
    public void Sin_un_administrador_valido_falla_y_dice_que_variable_corregir(
        string correo, string contrasena, string variable)
    {
        var error = Assert.Throws<InvalidOperationException>(() => api.Migrar("sin_administrador", new()
        {
            ["Administrador:Correo"] = correo,
            ["Administrador:Contrasena"] = contrasena == "larga" ? new string('a', 129) : contrasena,
        }));

        Assert.Contains(variable, error.Message);
    }

    [Fact]
    public void El_colaborador_es_opcional_y_una_segunda_ejecucion_no_cambia_nada()
    {
        Dictionary<string, string> Cuentas(string contrasena) => new()
        {
            ["Administrador:Correo"] = ApiConBase.CorreoAdministrador,
            ["Administrador:Contrasena"] = contrasena,
        };
        string? LeerHash()
        {
            string? hash = null;
            api.UsarComoMigraciones("segunda_vez", [], db => hash = db.Users.Single().PasswordHash);
            return hash;
        }

        api.Migrar("segunda_vez", Cuentas("primera-contrasena"));
        var original = LeerHash();
        api.Migrar("segunda_vez", Cuentas("segunda-contrasena"));

        Assert.Equal(original, LeerHash());
    }
}
