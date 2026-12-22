using System.ComponentModel.DataAnnotations;
using System.Security.Claims;
using Cemaco.Application;
using Cemaco.Application.Pedidos;
using Cemaco.Domain;
using Microsoft.AspNetCore.Http.HttpResults;

namespace Cemaco.Api.Panel;

internal static class PedidoEndpoints
{
    public static void MapPedidos(this IEndpointRouteBuilder panel)
    {
        var pedidos = panel.MapGroup("/pedidos");

        pedidos.MapGet("/", ListarAsync);
        pedidos.MapGet("/{id:guid}", BuscarAsync);
        pedidos.MapPut("/{id:guid}/estado", AvanzarAsync);
        pedidos.MapPost("/{id:guid}/cancelacion", CancelarAsync)
            .RequireAuthorization(politica => politica.RequireRole(nameof(Rol.Administrador)));
    }

    private static async Task<Ok<Pagina<PedidoEnLista>>> ListarAsync(
        SeguimientoService pedidos,
        CancellationToken cancelacion,
        [Range(1, 10_000, ErrorMessage = "La página no es válida.")] int pagina = 1,
        [EnumDataType(typeof(EstadoDePedido), ErrorMessage = "El estado no es válido.")] EstadoDePedido? estado = null) =>
        TypedResults.Ok(await pedidos.ListarAsync(pagina, estado, cancelacion));

    private static async Task<Results<Ok<PedidoDelPanel>, NotFound>> BuscarAsync(
        Guid id, SeguimientoService pedidos, CancellationToken cancelacion) =>
        Responder(await pedidos.BuscarAsync(id, cancelacion));

    private static async Task<Results<Ok<PedidoDelPanel>, NotFound>> AvanzarAsync(
        Guid id,
        NuevoEstado cambio,
        ClaimsPrincipal responsable,
        SeguimientoService pedidos,
        CancellationToken cancelacion) =>
        Responder(await pedidos.AvanzarAsync(id, cambio.Estado, responsable.Identity!.Name!, cancelacion));

    private static async Task<Results<Ok<PedidoDelPanel>, NotFound>> CancelarAsync(
        Guid id, ClaimsPrincipal responsable, SeguimientoService pedidos, CancellationToken cancelacion) =>
        Responder(await pedidos.CancelarAsync(id, responsable.Identity!.Name!, cancelacion));

    private static Results<Ok<PedidoDelPanel>, NotFound> Responder(PedidoDelPanel? pedido) =>
        pedido is null ? TypedResults.NotFound() : TypedResults.Ok(pedido);
}

/// <param name="Estado">
/// El que la persona vio como siguiente. Si otra ya avanzó el pedido, no coincide y no se salta ningún paso.
/// </param>
public sealed record NuevoEstado(EstadoDePedido Estado);
