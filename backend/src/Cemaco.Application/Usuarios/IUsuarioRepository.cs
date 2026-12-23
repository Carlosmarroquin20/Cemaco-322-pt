using Cemaco.Domain;

namespace Cemaco.Application.Usuarios;

/// <summary>Cada cambio se guarda junto con su línea del historial, para que no exista uno sin el otro.</summary>
public interface IUsuarioRepository
{
    /// <summary>Todos, primero los administradores y después por correo.</summary>
    Task<IReadOnlyList<UsuarioDelPanel>> ListarAsync(CancellationToken cancelacion);

    Task<UsuarioDelPanel?> BuscarAsync(Guid id, CancellationToken cancelacion);

    /// <exception cref="ConflictoException">El correo ya tiene cuenta.</exception>
    Task CrearAsync(UsuarioDelPanel usuario, string contrasena, CambioDelPanel cambio);

    /// <summary>También cierra las sesiones que tenga abiertas.</summary>
    /// <exception cref="ConflictoException">Otra persona lo cambió al mismo tiempo.</exception>
    Task GuardarSuspensionAsync(UsuarioDelPanel usuario, CambioDelPanel cambio);
}
