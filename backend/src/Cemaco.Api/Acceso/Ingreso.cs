using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Identity;

namespace Cemaco.Api.Acceso;

/// <summary>Comprueba contraseñas. Es igual para el personal y para los clientes, cada uno con sus cuentas.</summary>
internal static class Ingreso
{
    public static async Task<Results<NoContent, ProblemHttpResult>> EntrarAsync<TCuenta>(
        Credenciales credenciales,
        SignInManager<TCuenta> sesiones,
        IPasswordHasher<TCuenta> hasher,
        CancellationToken cancelacion)
        where TCuenta : class
    {
        await Turno<TCuenta>.Semaforo.WaitAsync(cancelacion);
        try
        {
            var cuenta = await sesiones.UserManager.FindByNameAsync(credenciales.Correo);
            if (cuenta is null || await sesiones.UserManager.IsLockedOutAsync(cuenta))
            {
                // Cuesta lo mismo que comprobar una contraseña: el tiempo no revela si la cuenta existe.
                hasher.HashPassword(cuenta!, credenciales.Contrasena);
                return Rechazar();
            }

            var resultado = await sesiones.PasswordSignInAsync(
                cuenta, credenciales.Contrasena, isPersistent: false, lockoutOnFailure: true);

            return resultado.Succeeded ? TypedResults.NoContent() : Rechazar();
        }
        finally
        {
            Turno<TCuenta>.Semaforo.Release();
        }
    }

    /// <summary>Para confirmar que quien tiene la sesión es el dueño. Los fallos también cuentan para el bloqueo.</summary>
    public static async Task<bool> ConfirmarContrasenaAsync<TCuenta>(
        TCuenta cuenta, string contrasena, SignInManager<TCuenta> sesiones, CancellationToken cancelacion)
        where TCuenta : class
    {
        await Turno<TCuenta>.Semaforo.WaitAsync(cancelacion);
        try
        {
            return (await sesiones.CheckPasswordSignInAsync(cuenta, contrasena, lockoutOnFailure: true)).Succeeded;
        }
        finally
        {
            Turno<TCuenta>.Semaforo.Release();
        }
    }

    public static async Task<NoContent> SalirAsync<TCuenta>(TCuenta cuenta, SignInManager<TCuenta> sesiones)
        where TCuenta : class
    {
        // Borrar la cookie solo afecta a este navegador; cambiar el sello invalida todas las copias.
        var resultado = await sesiones.UserManager.UpdateSecurityStampAsync(cuenta);
        if (!resultado.Succeeded)
        {
            throw new InvalidOperationException("No se pudo invalidar la sesión.");
        }

        await sesiones.SignOutAsync();
        return TypedResults.NoContent();
    }

    // Un solo mensaje para correo inexistente, contraseña incorrecta y cuenta bloqueada.
    private static ProblemHttpResult Rechazar() => TypedResults.Problem(
        "Correo o contraseña incorrectos. Después de varios intentos hay que esperar cinco minutos.",
        statusCode: StatusCodes.Status401Unauthorized);

    /// <summary>
    /// De uno en uno: si llegan varios intentos juntos, todos pasarían antes de que se cuente el primer fallo.
    /// También evita que un ataque acapare el procesador, porque comprobar una contraseña es costoso a propósito.
    /// Al ser genérica hay un turno por tipo de cuenta: un ataque a la tienda no demora la entrada al panel.
    /// </summary>
    private static class Turno<TCuenta>
    {
        public static readonly SemaphoreSlim Semaforo = new(1);
    }
}
