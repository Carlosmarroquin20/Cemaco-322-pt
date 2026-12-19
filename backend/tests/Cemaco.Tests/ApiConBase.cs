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
    private const string ContrasenaApi = "api-solo-de-prueba";

    private readonly PostgreSqlContainer _postgres = new PostgreSqlBuilder(LeerImagenDeCompose())
        .WithDatabase("cemaco")
        .WithUsername("cemaco_migraciones")
        .WithEnvironment("DB_API_PASSWORD", ContrasenaApi)
        .WithResourceMapping(
            FilePath.Of(Path.Combine(Repositorio.Raiz, "backend", "db", "usuario-api.sql")),
            DirectoryPath.Of("/docker-entrypoint-initdb.d/"))
        .Build();

    public async ValueTask InitializeAsync()
    {
        await _postgres.StartAsync();

        // Lo mismo que hace el contenedor de migraciones antes de que arranque la API.
        await using var migraciones = new WebApplicationFactory<Program>().WithWebHostBuilder(builder =>
            builder.UseSetting("Database:ConnectionString", _postgres.GetConnectionString()));
        await using var scope = migraciones.Services.CreateAsyncScope();
        await scope.ServiceProvider.GetRequiredService<CemacoDbContext>().Database.MigrateAsync();
    }

    protected override void ConfigureWebHost(IWebHostBuilder builder) =>
        builder.UseSetting("Database:ConnectionString", Conexion("cemaco", "cemaco_api", ContrasenaApi));

    public override async ValueTask DisposeAsync()
    {
        await base.DisposeAsync();
        await _postgres.DisposeAsync();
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
