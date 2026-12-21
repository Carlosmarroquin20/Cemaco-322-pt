using Cemaco.Application.Tarjetas;
using Cemaco.Domain;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace Cemaco.Infrastructure.Clientes;

public sealed class CuentasDeClientes(UserManager<Cliente> clientes, TarjetaService tarjetas)
{
    /// <summary>Crea la cuenta y su tarjeta en un solo guardado: no puede quedar una sin la otra.</summary>
    /// <exception cref="ConflictoException">El correo ya tiene cuenta.</exception>
    public async Task<Cliente> CrearAsync(string correo, string contrasena)
    {
        var id = Guid.CreateVersion7();
        var cliente = new Cliente { Id = id, UserName = correo, Email = correo, Tarjeta = tarjetas.Emitir(id) };

        try
        {
            var resultado = await clientes.CreateAsync(cliente, contrasena);
            if (resultado.Errors.Any(error => error.Code == nameof(IdentityErrorDescriber.DuplicateUserName)))
            {
                throw CorreoRepetido();
            }

            // Lo demás ya se validó antes de llegar aquí: si falla, es un error nuestro.
            return resultado.Succeeded ? cliente : throw new InvalidOperationException(resultado.ToString());
        }
        // Identity pregunta antes de guardar. Si llegan dos peticiones a la vez, solo la base puede decidirlo.
        catch (DbUpdateException error) when (error.InnerException is PostgresException
        {
            SqlState: PostgresErrorCodes.UniqueViolation,
            ConstraintName: ClienteConfiguration.IndiceDeCorreo,
        })
        {
            throw CorreoRepetido(error);
        }
    }

    private static ConflictoException CorreoRepetido(Exception? causa = null) =>
        new("Ya existe una cuenta con ese correo.", causa);
}
