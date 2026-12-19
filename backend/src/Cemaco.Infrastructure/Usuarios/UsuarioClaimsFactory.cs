using System.Security.Claims;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Options;

namespace Cemaco.Infrastructure.Usuarios;

/// <summary>Agrega el rol a los datos de la sesión, para decidir permisos sin otra consulta.</summary>
internal sealed class UsuarioClaimsFactory(UserManager<Usuario> usuarios, IOptions<IdentityOptions> options)
    : UserClaimsPrincipalFactory<Usuario>(usuarios, options)
{
    protected override async Task<ClaimsIdentity> GenerateClaimsAsync(Usuario user)
    {
        var identidad = await base.GenerateClaimsAsync(user);
        identidad.AddClaim(new Claim(ClaimTypes.Role, user.Rol.ToString()));
        return identidad;
    }
}
