using Cemaco.Application.Usuarios;
using Cemaco.Domain;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace Cemaco.Infrastructure.Usuarios;

internal sealed class UsuarioRepository(UserManager<Usuario> usuarios, CemacoDbContext db) : IUsuarioRepository
{
    // El nombre que le pone Identity.
    private const string IndiceDeCorreo = "UserNameIndex";

    // Suspender es un bloqueo sin fin: entrar ya rechaza las cuentas bloqueadas, sin revelar que existen.
    private static readonly DateTimeOffset SinFin = DateTimeOffset.MaxValue;

    public async Task<IReadOnlyList<UsuarioDelPanel>> ListarAsync(CancellationToken cancelacion) =>
        await Proyectar(db.Users.OrderBy(usuario => usuario.Rol).ThenBy(usuario => usuario.UserName))
            .ToListAsync(cancelacion);

    public Task<UsuarioDelPanel?> BuscarAsync(Guid id, CancellationToken cancelacion) =>
        Proyectar(db.Users.Where(usuario => usuario.Id == id)).SingleOrDefaultAsync(cancelacion);

    public async Task CrearAsync(UsuarioDelPanel usuario, string contrasena, CambioDelPanel cambio)
    {
        var nuevo = new Usuario
        {
            Id = usuario.Id,
            Rol = usuario.Rol,
            UserName = usuario.Correo,
            Email = usuario.Correo,
        };
        // Identity guarda en este mismo contexto, así que la cuenta y su historial van en una transacción.
        db.Add(cambio);

        try
        {
            var resultado = await usuarios.CreateAsync(nuevo, contrasena);
            if (resultado.Errors.Any(error => error.Code == nameof(IdentityErrorDescriber.DuplicateUserName)))
            {
                throw CorreoRepetido();
            }

            Exigir(resultado);
        }
        // Identity pregunta antes de guardar. Si llegan dos peticiones a la vez, solo la base puede decidirlo.
        catch (DbUpdateException error) when (error.InnerException is PostgresException
        {
            SqlState: PostgresErrorCodes.UniqueViolation,
            ConstraintName: IndiceDeCorreo,
        })
        {
            throw CorreoRepetido(error);
        }
    }

    public async Task GuardarSuspensionAsync(UsuarioDelPanel usuario, CambioDelPanel cambio)
    {
        var cuenta = await db.Users.SingleAsync(otro => otro.Id == usuario.Id);
        cuenta.LockoutEnd = usuario.Suspendido ? SinFin : null;
        db.Add(cambio);

        // Guarda todo lo anterior y además cambia el sello, que invalida las sesiones abiertas.
        var resultado = await usuarios.UpdateSecurityStampAsync(cuenta);
        if (resultado.Errors.Any(error => error.Code == nameof(IdentityErrorDescriber.ConcurrencyFailure)))
        {
            throw new ConflictoException("Esta cuenta cambió mientras la guardabas. Inténtalo otra vez.");
        }

        Exigir(resultado);
    }

    private static IQueryable<UsuarioDelPanel> Proyectar(IQueryable<Usuario> cuentas) =>
        cuentas.Select(usuario =>
            new UsuarioDelPanel(usuario.Id, usuario.UserName!, usuario.Rol, usuario.LockoutEnd == SinFin));

    // Lo demás ya se validó antes de llegar aquí: si falla, es un error nuestro.
    private static void Exigir(IdentityResult resultado)
    {
        if (!resultado.Succeeded)
        {
            throw new InvalidOperationException(resultado.ToString());
        }
    }

    private static ConflictoException CorreoRepetido(Exception? causa = null) =>
        new("Ya existe un usuario con ese correo.", causa);
}
