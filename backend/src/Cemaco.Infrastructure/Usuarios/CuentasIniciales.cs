using System.ComponentModel.DataAnnotations;
using Cemaco.Domain;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace Cemaco.Infrastructure.Usuarios;

// Corre junto con las migraciones y no en la API: así la API nunca recibe estas contraseñas.
internal sealed class CuentasIniciales(
    IOptions<CuentasInicialesOptions> options,
    IPasswordHasher<Usuario> hasher,
    ILookupNormalizer normalizer)
{
    public void Crear(DbContext db)
    {
        CrearSiNoExiste(db, Rol.Administrador, options.Value.Administrador);

        if (options.Value.Colaborador is { Correo: not "" } or { Contrasena: not "" })
        {
            CrearSiNoExiste(db, Rol.Colaborador, options.Value.Colaborador);
        }
    }

    private void CrearSiNoExiste(DbContext db, Rol rol, CuentaInicial cuenta)
    {
        if (db.Set<Usuario>().Any(usuario => usuario.Rol == rol))
        {
            return;
        }

        if (!new EmailAddressAttribute().IsValid(cuenta.Correo))
        {
            throw new InvalidOperationException(
                $"Falta la variable de entorno CuentasIniciales__{rol}__Correo o no es un correo válido.");
        }

        if (cuenta.Contrasena.Length is < Usuario.ContrasenaMinima or > Usuario.ContrasenaMaxima)
        {
            throw new InvalidOperationException(
                $"Falta la variable de entorno CuentasIniciales__{rol}__Contrasena o no tiene entre " +
                $"{Usuario.ContrasenaMinima} y {Usuario.ContrasenaMaxima} caracteres.");
        }

        var usuario = new Usuario
        {
            Rol = rol,
            UserName = cuenta.Correo,
            NormalizedUserName = normalizer.NormalizeName(cuenta.Correo),
            Email = cuenta.Correo,
            NormalizedEmail = normalizer.NormalizeEmail(cuenta.Correo),
            LockoutEnabled = true,
            SecurityStamp = Guid.NewGuid().ToString(),
        };
        usuario.PasswordHash = hasher.HashPassword(usuario, cuenta.Contrasena);

        db.Add(usuario);
        db.SaveChanges();
    }
}
