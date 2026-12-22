using System.Net;
using Cemaco.Infrastructure;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Npgsql;

namespace Cemaco.Tests;

[Collection<ColeccionConBase>]
public class BaseDeDatosTests(ApiConBase api)
{
    [Fact]
    public async Task Ready_responde_200_si_la_base_esta_disponible()
    {
        var respuesta = await api.CreateClient().GetAsync("/api/health/ready", TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.OK, respuesta.StatusCode);
    }

    [Theory]
    [InlineData("CREATE TABLE intrusa (id int)")]
    [InlineData("ALTER TABLE \"Usuarios\" ADD intrusa int")]
    [InlineData("DROP TABLE \"Usuarios\"")]
    [InlineData("UPDATE \"CambiosDelPanel\" SET \"Responsable\" = 'otro'")]
    [InlineData("DELETE FROM \"CambiosDelPanel\"")]
    [InlineData("TRUNCATE \"CambiosDelPanel\"")]
    public async Task La_API_no_puede_cambiar_las_tablas_ni_borrar_el_historial(string sql)
    {
        using var scope = api.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<CemacoDbContext>();

        var error = await Assert.ThrowsAsync<PostgresException>(
            () => db.Database.ExecuteSqlRawAsync(sql, TestContext.Current.CancellationToken));

        Assert.Equal(PostgresErrorCodes.InsufficientPrivilege, error.SqlState);
    }
}
