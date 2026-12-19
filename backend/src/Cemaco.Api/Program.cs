using Cemaco.Infrastructure;

var builder = WebApplication.CreateBuilder(args);

builder.WebHost.ConfigureKestrel(options => options.AddServerHeader = false);

builder.Services.AddProblemDetails();
builder.Services.AddInfrastructure();

var app = builder.Build();

app.UseExceptionHandler();
app.UseStatusCodePages();

// "live" no revisa la base: si lo hiciera, una caída de PostgreSQL reiniciaría también la API.
app.MapHealthChecks("/api/health/live", new() { Predicate = _ => false });
app.MapHealthChecks("/api/health/ready");

app.Run();
