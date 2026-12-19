using Cemaco.Api.Panel;
using Cemaco.Infrastructure;

var builder = WebApplication.CreateBuilder(args);

builder.WebHost.ConfigureKestrel(options => options.AddServerHeader = false);

builder.Services.AddProblemDetails();
builder.Services.AddValidation();
builder.Services.AddInfrastructure();
builder.Services.AddSesionDelPanel();

var app = builder.Build();

app.UseExceptionHandler();
app.UseStatusCodePages();
app.UseCookiePolicy();
app.UseAuthentication();
app.UseAuthorization();

// "live" no revisa la base: si lo hiciera, una caída de PostgreSQL reiniciaría también la API.
app.MapHealthChecks("/api/health/live", new() { Predicate = _ => false }).AllowAnonymous();
app.MapHealthChecks("/api/health/ready").AllowAnonymous();
app.MapPanel();

app.Run();
