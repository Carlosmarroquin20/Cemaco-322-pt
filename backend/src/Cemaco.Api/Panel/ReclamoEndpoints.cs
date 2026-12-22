using System.ComponentModel.DataAnnotations;
using System.Security.Claims;
using Cemaco.Application;
using Cemaco.Application.Reclamos;
using Cemaco.Domain;
using Microsoft.AspNetCore.Http.HttpResults;

namespace Cemaco.Api.Panel;

internal static class ReclamoEndpoints
{
    public static void MapReclamos(this IEndpointRouteBuilder panel)
    {
        var reclamos = panel.MapGroup("/reclamos");

        reclamos.MapGet("/", ListarAsync);
        reclamos.MapGet("/{id:guid}", BuscarAsync);
        reclamos.MapPost("/{id:guid}/revision", RevisarAsync);
        reclamos.MapPost("/{id:guid}/respuesta", CerrarAsync);
    }

    private static async Task<Ok<Pagina<ReclamoDelPanel>>> ListarAsync(
        ReclamoService reclamos,
        CancellationToken cancelacion,
        [Range(1, 10_000, ErrorMessage = "La página no es válida.")] int pagina = 1,
        [EnumDataType(typeof(EstadoDeReclamo), ErrorMessage = "El estado no es válido.")] EstadoDeReclamo? estado = null) =>
        TypedResults.Ok(await reclamos.ListarAsync(pagina, estado, cancelacion));

    private static async Task<Results<Ok<ReclamoDelPanel>, NotFound>> BuscarAsync(
        Guid id, ReclamoService reclamos, CancellationToken cancelacion) =>
        Responder(await reclamos.BuscarAsync(id, cancelacion));

    private static async Task<Results<Ok<ReclamoDelPanel>, NotFound>> RevisarAsync(
        Guid id, ClaimsPrincipal responsable, ReclamoService reclamos, CancellationToken cancelacion) =>
        Responder(await reclamos.RevisarAsync(id, responsable.Identity!.Name!, cancelacion));

    private static async Task<Results<Ok<ReclamoDelPanel>, NotFound>> CerrarAsync(
        Guid id,
        RespuestaDeReclamo respuesta,
        ClaimsPrincipal responsable,
        ReclamoService reclamos,
        CancellationToken cancelacion) =>
        Responder(await reclamos.CerrarAsync(id, respuesta, responsable.Identity!.Name!, cancelacion));

    private static Results<Ok<ReclamoDelPanel>, NotFound> Responder(ReclamoDelPanel? reclamo) =>
        reclamo is null ? TypedResults.NotFound() : TypedResults.Ok(reclamo);
}
