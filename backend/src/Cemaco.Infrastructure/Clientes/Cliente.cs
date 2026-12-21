using Cemaco.Domain;
using Microsoft.AspNetCore.Identity;

namespace Cemaco.Infrastructure.Clientes;

// Aparte de Usuario: con una sola tabla, crear una cuenta en la tienda revelaría qué correos son del panel, y
// fallar la contraseña en la tienda bloquearía a un administrador.
public sealed class Cliente : IdentityUser<Guid>
{
    /// <summary>Se guarda junto con la cuenta: no hay clientes sin tarjeta.</summary>
    public Tarjeta? Tarjeta { get; init; }
}
