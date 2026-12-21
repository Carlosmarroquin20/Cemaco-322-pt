using System.Net.Http.Json;
using Microsoft.AspNetCore.Mvc.Testing;

namespace Cemaco.Tests;

/// <summary>Lo que hace el navegador del personal: guardar cookies, pedir el token CSRF y entrar.</summary>
internal static class ClienteDelPanel
{
    private static CancellationToken Cancelacion => TestContext.Current.CancellationToken;

    // Con HTTPS, porque el cliente de pruebas no devuelve las cookies Secure por HTTP.
    public static HttpClient CrearClienteDelPanel(this WebApplicationFactory<Program> fabrica) =>
        fabrica.CreateClient(new() { BaseAddress = new Uri("https://localhost"), AllowAutoRedirect = false });

    public static Task<HttpResponseMessage> EntrarAsync(this HttpClient cliente, string? correo, string? contrasena) =>
        cliente.EnviarConTokenAsync(HttpMethod.Post, "/api/panel/sesion", new { correo, contrasena });

    public static async Task<HttpResponseMessage> EnviarConTokenAsync(
        this HttpClient cliente, HttpMethod metodo, string ruta, object? cuerpo = null)
    {
        var rutaDelToken = ruta.StartsWith("/api/cuenta") ? "/api/cuenta/csrf" : "/api/panel/csrf";
        var csrf = await cliente.GetFromJsonAsync<Dictionary<string, string>>(rutaDelToken, Cancelacion);
        var peticion = new HttpRequestMessage(metodo, ruta)
        {
            Content = cuerpo as HttpContent ?? (cuerpo is null ? null : JsonContent.Create(cuerpo)),
            Headers = { { "RequestVerificationToken", csrf!["token"] } },
        };

        return await cliente.SendAsync(peticion, Cancelacion);
    }
}
