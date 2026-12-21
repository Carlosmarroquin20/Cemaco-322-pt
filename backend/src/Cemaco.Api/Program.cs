using System.Text.Json;
using Cemaco.Api;
using Cemaco.Api.Panel;
using Cemaco.Api.Tienda;
using Cemaco.Infrastructure;

var builder = WebApplication.CreateBuilder(args);

builder.WebHost.ConfigureKestrel(options =>
{
    options.AddServerHeader = false;
    // Suficiente para cualquier JSON de esta API. Lo normal son 30 MB, y entrar no exige sesión.
    options.Limits.MaxRequestBodySize = 64 * 1024;
});

builder.Services.AddProblemDetails();
builder.Services.AddExceptionHandler<NegocioExceptionHandler>();
builder.Services.AddValidation();
// Los errores de validación nombran cada campo igual que el JSON: "precio" y no "Precio".
builder.Services.ConfigureHttpJsonOptions(options =>
    options.SerializerOptions.DictionaryKeyPolicy = JsonNamingPolicy.CamelCase);
// Así NegocioExceptionHandler puede decir qué campo no se pudo leer; si no, la respuesta sería un 400 sin explicación.
builder.Services.Configure<RouteHandlerOptions>(options => options.ThrowOnBadRequest = true);
builder.Services.AddInfrastructure();
builder.Services.AddSesionDelPanel();
builder.Services.AddSesionDeCliente();
builder.Services.AddLimitesPorVisitante();

var app = builder.Build();

// Primero: lo que sigue debe ver la dirección del visitante y no la del frontend.
app.UseForwardedHeaders();
// Que el navegador no interprete una respuesta como algo distinto de lo que declara. Next.js solo agrega
// esta cabecera a sus páginas. Va al final de la respuesta porque un error borra las anteriores.
app.Use((context, next) =>
{
    context.Response.OnStarting(() =>
    {
        context.Response.Headers.XContentTypeOptions = "nosniff";
        return Task.CompletedTask;
    });
    return next(context);
});
app.UseExceptionHandler();
app.UseStatusCodePages();
app.UseCookiePolicy();
app.UseAuthentication();
app.UseAuthorization();
app.UseRateLimiter();

// "live" no revisa la base: si lo hiciera, una caída de PostgreSQL reiniciaría también la API.
app.MapHealthChecks("/api/health/live", new() { Predicate = _ => false }).AllowAnonymous();
app.MapHealthChecks("/api/health/ready").AllowAnonymous();
app.MapPanel();
app.MapTienda();
app.MapCuenta();

app.Run();
