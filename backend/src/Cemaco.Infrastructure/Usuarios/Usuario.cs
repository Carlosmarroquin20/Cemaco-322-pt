using Cemaco.Domain;
using Microsoft.AspNetCore.Identity;

namespace Cemaco.Infrastructure.Usuarios;

// Vive en Infrastructure porque hereda de Identity, y Domain no depende de paquetes.
public sealed class Usuario : IdentityUser<Guid>
{
    public const int ContrasenaMinima = 12;
    public const int ContrasenaMaxima = 128;

    public required Rol Rol { get; init; }
}
