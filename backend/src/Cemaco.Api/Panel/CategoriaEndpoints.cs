using System.Security.Claims;
using Cemaco.Application.Categorias;
using Cemaco.Domain;
using Microsoft.AspNetCore.Http.HttpResults;

namespace Cemaco.Api.Panel;

internal static class CategoriaEndpoints
{
    public static void MapCategorias(this IEndpointRouteBuilder panel)
    {
        var categorias = panel.MapGroup("/categorias");

        categorias.MapGet("/", ListarAsync);
        categorias.MapPost("/", CrearAsync);
        categorias.MapPut("/{id:guid}", ActualizarAsync);
        categorias.MapDelete("/{id:guid}", EliminarAsync)
            .RequireAuthorization(politica => politica.RequireRole(nameof(Rol.Administrador)));
    }

    private static async Task<Ok<IReadOnlyList<OpcionDeCategoria>>> ListarAsync(
        CategoriaService categorias, CancellationToken cancelacion) =>
        TypedResults.Ok(await categorias.ListarCategoriasAsync(cancelacion));

    private static async Task<Created<OpcionDeCategoria>> CrearAsync(
        DatosDeCategoria datos, ClaimsPrincipal responsable, CategoriaService categorias, CancellationToken cancelacion)
    {
        var categoria = await categorias.CrearCategoriaAsync(datos, responsable.Identity!.Name!, cancelacion);
        return TypedResults.Created($"/api/panel/categorias/{categoria.Id}", categoria);
    }

    private static async Task<Results<Ok<OpcionDeCategoria>, NotFound>> ActualizarAsync(
        Guid id,
        DatosDeCategoria datos,
        ClaimsPrincipal responsable,
        CategoriaService categorias,
        CancellationToken cancelacion) =>
        await categorias.ActualizarCategoriaAsync(id, datos, responsable.Identity!.Name!, cancelacion) is { } categoria
            ? TypedResults.Ok(categoria)
            : TypedResults.NotFound();

    private static async Task<Results<NoContent, NotFound>> EliminarAsync(
        Guid id, ClaimsPrincipal responsable, CategoriaService categorias, CancellationToken cancelacion) =>
        await categorias.EliminarCategoriaAsync(id, responsable.Identity!.Name!, cancelacion)
            ? TypedResults.NoContent()
            : TypedResults.NotFound();
}
