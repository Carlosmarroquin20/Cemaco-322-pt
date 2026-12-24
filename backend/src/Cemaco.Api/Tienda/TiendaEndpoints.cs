using System.ComponentModel.DataAnnotations;
using Cemaco.Application;
using Cemaco.Application.Asistente;
using Cemaco.Application.Busqueda;
using Cemaco.Application.Carrito;
using Cemaco.Application.Categorias;
using Cemaco.Application.Pedidos;
using Cemaco.Application.Productos;
using Cemaco.Application.Servicios;
using Microsoft.AspNetCore.Http.HttpResults;

namespace Cemaco.Api.Tienda;

internal static class TiendaEndpoints
{
    public static void MapTienda(this IEndpointRouteBuilder app)
    {
        var productos = app.MapGroup("/api/productos").AllowAnonymous();

        productos.MapGet("/", ListarAsync);
        productos.MapGet("/{id:guid}", BuscarAsync);
        productos.MapGet("/{id:guid}/imagenes/{imagenId:guid}", AbrirImagenAsync);
        app.MapGet("/api/categorias", ListarCategoriasAsync).AllowAnonymous();
        app.MapGet("/api/entregas", () => TypedResults.Ok(PedidoService.OpcionesDeEntrega)).AllowAnonymous();
        app.MapGet("/api/servicios/{id}", BuscarServicio).AllowAnonymous();
        // POST porque la lista va en el cuerpo, pero no guarda nada: por eso no pide sesión ni token CSRF.
        app.MapPost("/api/carrito", RevisarCarritoAsync).AllowAnonymous();

        var asistente = app.MapGroup("/api/asistente").AllowAnonymous();
        asistente.MapGet("/", VerEstadoDelAsistenteAsync).RequireRateLimiting(LimitesPorVisitante.AsistenteEstado);
        // Como el carrito: no guarda nada del visitante, así que no pide sesión ni token CSRF.
        asistente.MapPost("/", ConsultarAlAsistenteAsync).RequireRateLimiting(LimitesPorVisitante.Asistente);
    }

    private static Results<Ok<PaginaDeServicio>, NotFound> BuscarServicio(string id) =>
        PaginaDeServicio.Todas.FirstOrDefault(pagina => pagina.Id == id) is { } pagina
            ? TypedResults.Ok(pagina)
            : TypedResults.NotFound();

    private static async Task<Ok<EstadoDelAsistente>> VerEstadoDelAsistenteAsync(
        AsistenteService asistente, CancellationToken cancelacion) =>
        TypedResults.Ok(await asistente.VerEstadoAsync(cancelacion));

    private static async Task<Ok<RespuestaDelAsistente>> ConsultarAlAsistenteAsync(
        ConsultaAlAsistente consulta, AsistenteService asistente, CancellationToken cancelacion) =>
        TypedResults.Ok(await asistente.ResponderAsync(consulta, cancelacion));

    private static async Task<Ok<CarritoRevisado>> RevisarCarritoAsync(
        RevisionDeCarrito revision, CarritoService carrito, CancellationToken cancelacion) =>
        TypedResults.Ok(await carrito.RevisarAsync(revision, cancelacion));

    private static async Task<Ok<Pagina<ProductoDeTienda>>> ListarAsync(
        ProductoService productos,
        CancellationToken cancelacion,
        [Range(1, 10_000, ErrorMessage = "La página no es válida.")] int pagina = 1,
        [MaxLength(Buscador.TextoMaximo, ErrorMessage = "La búsqueda acepta hasta {1} caracteres.")] string buscar = "",
        Guid? categoria = null) =>
        TypedResults.Ok(await productos.ListarProductosDeTiendaAsync(pagina, buscar, categoria, cancelacion));

    private static async Task<Results<Ok<DetalleDeTienda>, NotFound>> BuscarAsync(
        Guid id, ProductoService productos, CancellationToken cancelacion) =>
        await productos.BuscarProductoDeTiendaAsync(id, cancelacion) is { } producto
            ? TypedResults.Ok(producto)
            : TypedResults.NotFound();

    private static async Task<Ok<IReadOnlyList<OpcionDeCategoria>>> ListarCategoriasAsync(
        CategoriaService categorias, CancellationToken cancelacion) =>
        TypedResults.Ok(await categorias.ListarCategoriasAsync(cancelacion));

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
