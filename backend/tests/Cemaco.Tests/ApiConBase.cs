using Cemaco.Infrastructure;
using DotNet.Testcontainers.Builders;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Npgsql;
using Testcontainers.PostgreSql;

namespace Cemaco.Tests;

/// <summary>Las clases de esta colección comparten una sola base: un contenedor por clase gasta tiempo y memoria.</summary>
[CollectionDefinition]
public sealed class ColeccionConBase : ICollectionFixture<ApiConBase>;

/// <summary>API completa con un PostgreSQL real, preparado igual que en compose.yaml.</summary>
public sealed class ApiConBase : WebApplicationFactory<Program>, IAsyncLifetime
{
    public const string CorreoAdministrador = "admin@prueba.test";
    public const string CorreoColaborador = "colaborador@prueba.test";
    public const string Contrasena = "clave-solo-de-prueba";

    private const string ContrasenaApi = "api-solo-de-prueba";

    public static string LlaveDeTarjetas { get; } = Convert.ToBase64String(new byte[32]);

    public static Dictionary<string, string> Cuentas => new()
    {
        ["Administrador:Correo"] = CorreoAdministrador,
        ["Administrador:Contrasena"] = Contrasena,
        ["Colaborador:Correo"] = CorreoColaborador,
        ["Colaborador:Contrasena"] = Contrasena,
    };

    private readonly PostgreSqlContainer _postgres = new PostgreSqlBuilder(LeerImagenDeCompose())
        .WithDatabase("cemaco")
        .WithUsername("cemaco_migraciones")
        .WithEnvironment("DB_API_PASSWORD", ContrasenaApi)
        .WithResourceMapping(
            FilePath.Of(Path.Combine(Repositorio.Raiz, "backend", "db", "usuario-api.sql")),
            DirectoryPath.Of("/docker-entrypoint-initdb.d/"))
        .Build();

    public string CarpetaDeImagenes { get; } = Directory.CreateTempSubdirectory("cemaco-").FullName;

    public async ValueTask InitializeAsync()
    {
        await _postgres.StartAsync();
        Migrar("cemaco", Cuentas);
    }

    /// <summary>Hace lo mismo que el contenedor de migraciones. Si la base no existe, la crea.</summary>
    public void Migrar(string baseDeDatos, Dictionary<string, string> cuentas) =>
        UsarComoMigraciones(baseDeDatos, cuentas, db => db.Database.Migrate());

    public void UsarComoMigraciones(
        string baseDeDatos, Dictionary<string, string> cuentas, Action<CemacoDbContext> accion)
    {
        using var migraciones = new WebApplicationFactory<Program>().WithWebHostBuilder(builder =>
        {
            builder.UseSetting("Database:ConnectionString", Conexion(baseDeDatos, "cemaco_migraciones", PostgreSqlBuilder.DefaultPassword));
            builder.UseSetting("Imagenes:Carpeta", CarpetaDeImagenes);
            builder.UseSetting("Tarjetas:Llave", LlaveDeTarjetas);
            foreach (var (nombre, valor) in cuentas)
            {
                builder.UseSetting($"CuentasIniciales:{nombre}", valor);
            }
        });
        using var scope = migraciones.Services.CreateScope();
        accion(scope.ServiceProvider.GetRequiredService<CemacoDbContext>());
    }

    protected override void ConfigureWebHost(IWebHostBuilder builder) => builder
        .UseSetting("Database:ConnectionString", Conexion("cemaco", "cemaco_api", ContrasenaApi))
        .UseSetting("Imagenes:Carpeta", CarpetaDeImagenes)
        .UseSetting("Tarjetas:Llave", LlaveDeTarjetas);

    public override async ValueTask DisposeAsync()
    {
        await base.DisposeAsync();
        await _postgres.DisposeAsync();
        Directory.Delete(CarpetaDeImagenes, recursive: true);
    }

    private string Conexion(string baseDeDatos, string usuario, string contrasena) =>
        new NpgsqlConnectionStringBuilder(_postgres.GetConnectionString())
        {
            Database = baseDeDatos,
            Username = usuario,
            Password = contrasena,
        }.ConnectionString;

    private static string LeerImagenDeCompose() =>
        File.ReadLines(Path.Combine(Repositorio.Raiz, "compose.yaml"))
            .Select(linea => linea.Trim())
            .Single(linea => linea.StartsWith("image: postgres:"))["image: ".Length..];
}
