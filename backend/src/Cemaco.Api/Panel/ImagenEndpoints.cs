using System.Security.Claims;
using Cemaco.Application.Productos;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Mvc;

namespace Cemaco.Api.Panel;

/// <summary>Cada cambio exige la versión que se tenía en pantalla y devuelve el producto con la nueva.</summary>
internal static class ImagenEndpoints
{
    private const int PesoMaximo = 5 * 1024 * 1024;

    public static void MapImagenes(this IEndpointRouteBuilder panel)
    {
        var imagenes = panel.MapGroup("/productos/{id:guid}/imagenes");

        // Solo aquí se amplía el límite de 64 KB de la API.
        imagenes.MapPost("/", AgregarAsync).WithMetadata(new RequestSizeLimitAttribute(PesoMaximo));
        imagenes.MapPut("/", OrdenarAsync);
        imagenes.MapGet("/{imagenId:guid}", AbrirAsync);
        imagenes.MapDelete("/{imagenId:guid}", QuitarAsync);
    }

    // El cuerpo es el archivo, sin formulario: no hay nombre ni tipo enviados por el usuario en los que confiar.
    private static async Task<Results<Ok<ProductoDelPanel>, NotFound>> AgregarAsync(
        Guid id,
        uint version,
        Stream archivo,
        ClaimsPrincipal responsable,
        ImagenService imagenes,
        CancellationToken cancelacion)
    {
        using var original = new MemoryStream();
        await archivo.CopyToAsync(original, cancelacion);

        return Responder(await imagenes.AgregarImagenAsync(
            id, version, original.ToArray(), responsable.Identity!.Name!, cancelacion));
    }

    private static async Task<Results<Ok<ProductoDelPanel>, NotFound>> OrdenarAsync(
        Guid id,
        uint version,
        Guid[] orden,
        ClaimsPrincipal responsable,
        ImagenService imagenes,
        CancellationToken cancelacion) =>
        Responder(await imagenes.OrdenarImagenesAsync(
            id, version, orden, responsable.Identity!.Name!, cancelacion));

    private static async Task<Results<Ok<ProductoDelPanel>, NotFound>> QuitarAsync(
        Guid id,
        uint version,
        Guid imagenId,
        ClaimsPrincipal responsable,
        ImagenService imagenes,
        CancellationToken cancelacion) =>
        Responder(await imagenes.QuitarImagenAsync(
            id, version, imagenId, responsable.Identity!.Name!, cancelacion));

    private static async Task<Results<FileStreamHttpResult, NotFound>> AbrirAsync(
        Guid id, Guid imagenId, ImagenService imagenes, CancellationToken cancelacion, bool miniatura = false) =>
        await imagenes.AbrirImagenAsync(id, imagenId, miniatura, cancelacion) is { } imagen
            ? TypedResults.Stream(imagen, "image/webp")
            : TypedResults.NotFound();

    private static Results<Ok<ProductoDelPanel>, NotFound> Responder(ProductoDelPanel? producto) =>
        producto is null ? TypedResults.NotFound() : TypedResults.Ok(producto);
}
