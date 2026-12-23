using Cemaco.Domain;

namespace Cemaco.Application.Usuarios;

public sealed class UsuarioService(IUsuarioRepository usuarios)
{
    public Task<IReadOnlyList<UsuarioDelPanel>> ListarAsync(CancellationToken cancelacion) =>
        usuarios.ListarAsync(cancelacion);

    /// <summary>Siempre es un Colaborador: un Administrador no se crea ni se suspende desde el panel.</summary>
    public async Task<UsuarioDelPanel> CrearColaboradorAsync(string correo, string contrasena, string responsable)
    {
        var usuario = new UsuarioDelPanel(Guid.CreateVersion7(), correo, Rol.Colaborador, Suspendido: false);
        await usuarios.CrearAsync(usuario, contrasena, Registrar(usuario, AccionDelPanel.Crear, responsable));
        return usuario;
    }

    /// <returns>Nulo si no existe.</returns>
    /// <exception cref="ConflictoException">Es un Administrador, u otra persona lo cambió al mismo tiempo.</exception>
    public async Task<UsuarioDelPanel?> CambiarSuspensionAsync(
        Guid id, bool suspendido, string responsable, CancellationToken cancelacion)
    {
        var usuario = await usuarios.BuscarAsync(id, cancelacion);
        if (usuario is null || usuario.Suspendido == suspendido)
        {
            return usuario;
        }

        // Así nadie se deja fuera a sí mismo ni deja al sistema sin quien lo administre.
        if (usuario.Rol == Rol.Administrador)
        {
            throw new ConflictoException("Un Administrador no se puede suspender desde el panel.");
        }

        var cambiado = usuario with { Suspendido = suspendido };
        var accion = suspendido ? AccionDelPanel.Suspender : AccionDelPanel.Reactivar;
        await usuarios.GuardarSuspensionAsync(cambiado, Registrar(cambiado, accion, responsable));
        return cambiado;
    }

    private static CambioDelPanel Registrar(UsuarioDelPanel usuario, AccionDelPanel accion, string responsable) =>
        new(responsable, accion, ElementoDelPanel.Usuario, usuario.Id, usuario.Correo, []);
}
