using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace Cemaco.Infrastructure.Clientes;

/// <summary>Igual que la de Identity, pero con su propia cookie: entrar a la tienda no toca la sesión del panel.</summary>
public sealed class SesionesDeClientes : SignInManager<Cliente>
{
    public const string Esquema = "Cliente";

    public SesionesDeClientes(
        UserManager<Cliente> clientes,
        IHttpContextAccessor contexto,
        IUserClaimsPrincipalFactory<Cliente> claims,
        IOptions<IdentityOptions> opciones,
        ILogger<SignInManager<Cliente>> logger,
        IAuthenticationSchemeProvider esquemas,
        IUserConfirmation<Cliente> confirmacion)
        : base(clientes, contexto, claims, opciones, logger, esquemas, confirmacion) =>
        AuthenticationScheme = Esquema;
}
