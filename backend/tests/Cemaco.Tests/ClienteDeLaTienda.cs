namespace Cemaco.Tests;

/// <summary>Peticiones de un visitante de la tienda y de un cliente con cuenta.</summary>
internal static class ClienteDeLaTienda
{
    public const string Contrasena = "clave-de-un-cliente";

    private static int _visitantes;

    public static string CorreoNuevo() => $"o'{Guid.NewGuid():N}@prueba.test";

    /// <summary>Cada uno con su dirección, para que el límite de una prueba no afecte a las demás.</summary>
    public static HttpClient CrearVisitante(this ApiConBase api, bool conCookies = true)
    {
        var cliente = api.CreateClient(new()
        {
            BaseAddress = new Uri("https://localhost"),
            AllowAutoRedirect = false,
            HandleCookies = conCookies,
        });
        var numero = Interlocked.Increment(ref _visitantes);
        cliente.DefaultRequestHeaders.Add("X-Forwarded-For", $"198.51.{numero / 256}.{numero % 256}");
        return cliente;
    }

    public static Task<HttpResponseMessage> CrearCuentaAsync(
        this HttpClient cliente, string correo, string contrasena = Contrasena) =>
        cliente.EnviarConTokenAsync(HttpMethod.Post, "/api/cuenta", new { correo, contrasena });
}
