using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Cemaco.Application.Pedidos;
using Cemaco.Application.Tarjetas;
using Cemaco.Domain;
using Cemaco.Infrastructure;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace Cemaco.Tests;

/// <summary>Clientes que compran con su tarjeta, por la misma API que usa la tienda.</summary>
internal static class ComprasDePrueba
{
    public const string Ruta = "/api/cuenta/pedidos";

    private static CancellationToken Cancelacion => TestContext.Current.CancellationToken;

    public static async Task<(HttpClient Cliente, DatosDeTarjeta Tarjeta)> CrearClienteAsync(this ApiConBase api)
    {
        var cliente = api.CrearVisitante();
        await cliente.CrearCuentaAsync(ClienteDeLaTienda.CorreoNuevo());
        var respuesta = await cliente.EnviarConTokenAsync(
            HttpMethod.Post, "/api/cuenta/tarjeta/datos", new { contrasena = ClienteDeLaTienda.Contrasena });
        return (cliente, (await respuesta.Content.ReadFromJsonAsync<DatosDeTarjeta>(Cancelacion))!);
    }

    public static Task<HttpResponseMessage> PagarAsync(HttpClient cliente, PedidoNuevo pedido) =>
        cliente.EnviarConTokenAsync(HttpMethod.Post, Ruta, pedido);

    public static async Task<PedidoDelCliente> PagarBienAsync(HttpClient cliente, PedidoNuevo pedido)
    {
        var respuesta = await PagarAsync(cliente, pedido);
        Assert.Equal(HttpStatusCode.OK, respuesta.StatusCode);
        return (await respuesta.Content.ReadFromJsonAsync<PedidoDelCliente>(Cancelacion))!;
    }

    public static async Task<decimal> LeerSaldoAsync(HttpClient cliente) =>
        (await cliente.GetFromJsonAsync<JsonElement>("/api/cuenta/tarjeta", Cancelacion)).GetProperty("saldo").GetDecimal();

    public static async Task<int> LeerInventarioAsync(this ApiConBase api, Producto producto)
    {
        using var scope = api.Services.CreateScope();
        return await scope.ServiceProvider.GetRequiredService<CemacoDbContext>().Productos
            .Where(p => p.Id == producto.Id).Select(p => p.Inventario).SingleAsync(Cancelacion);
    }

    /// <summary>
    /// Retiene una fila hasta que todas las acciones la estén esperando. Si solo se enviaran juntas, una podría
    /// terminar antes de que la otra empiece y la prueba no comprobaría nada.
    /// </summary>
    public static async Task<T[]> RetenerAsync<T>(
        this ApiConBase api, FormattableString bloqueo, params Func<Task<T>>[] acciones)
    {
        using var scope = api.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<CemacoDbContext>();
        await using var retencion = await db.Database.BeginTransactionAsync(Cancelacion);
        await db.Database.ExecuteSqlAsync(bloqueo, Cancelacion);

        var enCurso = Task.WhenAll(acciones.Select(accion => accion()));
        // Desde otra conexión: dentro de una transacción, PostgreSQL repite siempre la primera respuesta.
        using var otroScope = api.Services.CreateScope();
        var esperando = otroScope.ServiceProvider.GetRequiredService<CemacoDbContext>().Database
            .SqlQuery<int>($"SELECT count(*)::int AS \"Value\" FROM pg_stat_activity WHERE wait_event_type = 'Lock'");
        using var limite = CancellationTokenSource.CreateLinkedTokenSource(Cancelacion);
        limite.CancelAfter(TimeSpan.FromSeconds(20));
        while (await esperando.SingleAsync(limite.Token) < acciones.Length)
        {
            await Task.Delay(20, limite.Token);
        }

        await retencion.RollbackAsync(Cancelacion);
        return await enCurso;
    }
}
