using System.ComponentModel.DataAnnotations;
using System.Security.Claims;
using Cemaco.Application;
using Cemaco.Application.Productos;
using Cemaco.Domain;
using Microsoft.AspNetCore.Http.HttpResults;

namespace Cemaco.Api.Panel;

internal static class ProductoEndpoints
{
    public static void MapProductos(this IEndpointRouteBuilder panel)
    {
        var productos = panel.MapGroup("/productos");

        productos.MapGet("/", ListarAsync);
        productos.MapGet("/resumen", ResumirAsync);
        productos.MapGet("/{id:guid}", BuscarAsync);
        productos.MapPost("/", CrearAsync);
        productos.MapPut("/{id:guid}", ActualizarAsync);
        productos.MapDelete("/{id:guid}", EliminarAsync)
            .RequireAuthorization(politica => politica.RequireRole(nameof(Rol.Administrador)));
    }

    private static async Task<Ok<Pagina<ProductoDelPanel>>> ListarAsync(
        ProductoService productos,
        CancellationToken cancelacion,
        [Range(1, 10_000, ErrorMessage = "La página no es válida.")] int pagina = 1,
        [MaxLength(DatosDeProducto.NombreMaximo, ErrorMessage = "La búsqueda acepta hasta {1} caracteres.")]
        [RegularExpression(@"\P{Cc}+", ErrorMessage = "La búsqueda tiene caracteres no válidos.")]
        string buscar = "",
        [AllowedValues(
            FiltroDelPanel.Todos, FiltroDelPanel.Publicados, FiltroDelPanel.StockBajo, FiltroDelPanel.SinImagen,
            ErrorMessage = "El filtro no es válido.")]
        string filtro = FiltroDelPanel.Todos) =>
        TypedResults.Ok(await productos.ListarProductosAsync(pagina, buscar, filtro, cancelacion));

    private static async Task<Ok<ResumenDeProductos>> ResumirAsync(
        ProductoService productos, CancellationToken cancelacion) =>
        TypedResults.Ok(await productos.ResumirProductosAsync(cancelacion));

    private static async Task<Results<Ok<ProductoDelPanel>, NotFound>> BuscarAsync(
        Guid id, ProductoService productos, CancellationToken cancelacion) =>
        await productos.BuscarProductoAsync(id, cancelacion) is { } producto
            ? TypedResults.Ok(producto)
            : TypedResults.NotFound();

    private static async Task<Created<ProductoDelPanel>> CrearAsync(
        DatosDeProducto datos, ClaimsPrincipal responsable, ProductoService productos, CancellationToken cancelacion)
    {
        var producto = await productos.CrearProductoAsync(datos, responsable.Identity!.Name!, cancelacion);
        return TypedResults.Created($"/api/panel/productos/{producto.Id}", producto);
    }

    private static async Task<Results<Ok<ProductoDelPanel>, NotFound>> ActualizarAsync(
        Guid id,
        uint version,
        DatosDeProducto datos,
        ClaimsPrincipal responsable,
        ProductoService productos,
        CancellationToken cancelacion) =>
        await productos.ActualizarProductoAsync(
            id, version, datos, responsable.Identity!.Name!, cancelacion) is { } producto
            ? TypedResults.Ok(producto)
            : TypedResults.NotFound();

    private static async Task<Results<NoContent, NotFound>> EliminarAsync(
        Guid id, ClaimsPrincipal responsable, ProductoService productos, CancellationToken cancelacion) =>
        await productos.EliminarProductoAsync(id, responsable.Identity!.Name!, cancelacion)
            ? TypedResults.NoContent()
            : TypedResults.NotFound();
}
