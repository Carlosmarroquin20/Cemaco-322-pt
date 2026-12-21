using Microsoft.AspNetCore.Authentication.Cookies;

namespace Cemaco.Api.Acceso;

internal static class CookieDeSesion
{
    public static void Configurar(CookieAuthenticationOptions options, string nombre)
    {
        // Con el prefijo __Host-, el navegador rechaza la cookie si no es Secure o si viene de un subdominio.
        options.Cookie.Name = $"__Host-{nombre}";
        options.ExpireTimeSpan = TimeSpan.FromHours(8);
        options.SlidingExpiration = false;
        // Una API responde con un código; a qué pantalla ir lo decide el frontend.
        options.Events.OnRedirectToLogin = context => Responder(context.Response, StatusCodes.Status401Unauthorized);
        options.Events.OnRedirectToAccessDenied = context => Responder(context.Response, StatusCodes.Status403Forbidden);
    }

    private static Task Responder(HttpResponse respuesta, int codigo)
    {
        respuesta.StatusCode = codigo;
        return Task.CompletedTask;
    }
}
