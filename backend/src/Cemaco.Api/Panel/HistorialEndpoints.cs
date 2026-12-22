using System.ComponentModel.DataAnnotations;
using Cemaco.Application;
using Cemaco.Application.Historial;
using Cemaco.Domain;
using Microsoft.AspNetCore.Http.HttpResults;

namespace Cemaco.Api.Panel;

internal static class HistorialEndpoints
{
    // Solo el Administrador: muestra el correo y el trabajo de todo el personal.
    public static void MapHistorial(this IEndpointRouteBuilder panel) =>
        panel.MapGet("/historial", ListarAsync)
            .RequireAuthorization(politica => politica.RequireRole(nameof(Rol.Administrador)));

    private static async Task<Ok<Pagina<CambioDelPanel>>> ListarAsync(
        IHistorialRepository historial,
        CancellationToken cancelacion,
        [Range(1, 10_000, ErrorMessage = "La página no es válida.")] int pagina = 1,
        Guid? elemento = null) =>
        TypedResults.Ok(await historial.ListarAsync(pagina, elemento, cancelacion));
}
