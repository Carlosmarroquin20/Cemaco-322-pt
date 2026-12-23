using Cemaco.Domain;

namespace Cemaco.Application.Usuarios;

public sealed record UsuarioDelPanel(Guid Id, string Correo, Rol Rol, bool Suspendido);
