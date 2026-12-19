using System.ComponentModel.DataAnnotations;
using Cemaco.Application;
using Cemaco.Application.Productos;
using Microsoft.AspNetCore.Http.HttpResults;

namespace Cemaco.Api.Tienda;

internal static class TiendaEndpoints
{
    public static void MapTienda(this IEndpointRouteBuilder app)
    {
        var productos = app.MapGroup("/api/productos").AllowAnonymous();

        productos.MapGet("/", ListarAsync);
    }

    private static async Task<Ok<Pagina<ProductoDeTienda>>> ListarAsync(
        ProductoService productos,
        CancellationToken cancelacion,
        [Range(1, 10_000, ErrorMessage = "La página no es válida.")] int pagina = 1) =>
        TypedResults.Ok(await productos.ListarProductosDeTiendaAsync(pagina, cancelacion));
}
