using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;

namespace Cemaco.Tests;

/// <summary>API completa en memoria, configurada con una base de datos que no responde.</summary>
public sealed class ApiSinBase : WebApplicationFactory<Program>
{
    protected override void ConfigureWebHost(IWebHostBuilder builder) => builder
        .UseSetting("Database:ConnectionString", "Host=127.0.0.1;Port=1;Timeout=1;Database=prueba")
        .UseSetting("Imagenes:Carpeta", Path.GetTempPath())
        .UseSetting("Tarjetas:Llave", ApiConBase.LlaveDeTarjetas);
}
