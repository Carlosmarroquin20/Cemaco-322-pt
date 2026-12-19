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
        productos.MapGet("/{id:guid}/imagenes/{imagenId:guid}", AbrirImagenAsync);
    }

    private static async Task<Ok<Pagina<ProductoDeTienda>>> ListarAsync(
        ProductoService productos,
        CancellationToken cancelacion,
        [Range(1, 10_000, ErrorMessage = "La página no es válida.")] int pagina = 1) =>
        TypedResults.Ok(await productos.ListarProductosDeTiendaAsync(pagina, cancelacion));

    private static async Task<Results<FileStreamHttpResult, NotFound>> AbrirImagenAsync(
        Guid id,
        Guid imagenId,
        ImagenService imagenes,
        HttpResponse respuesta,
        CancellationToken cancelacion,
        bool miniatura = false)
    {
        var imagen = await imagenes.AbrirImagenPublicadaAsync(id, imagenId, miniatura, cancelacion);
        if (imagen is null)
        {
            return TypedResults.NotFound();
        }

        // Una imagen nunca cambia, pero puede dejar de publicarse: por eso una hora y no un año.
        respuesta.Headers.CacheControl = "public, max-age=3600";
        return TypedResults.Stream(imagen, "image/webp");
    }
}
