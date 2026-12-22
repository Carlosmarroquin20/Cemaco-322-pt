using Cemaco.Application;
using Cemaco.Application.Productos;
using Cemaco.Domain;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace Cemaco.Infrastructure.Productos;

internal sealed class ProductoRepository(CemacoDbContext db) : IProductoRepository
{
    public Task<Pagina<Producto>> ListarAsync(
        int numero, string busqueda, string filtro, CancellationToken cancelacion)
    {
        var encontrados = filtro switch
        {
            FiltroDelPanel.Todos => db.Productos,
            FiltroDelPanel.Publicados => db.Productos.Where(Producto.VisibleEnTienda),
            FiltroDelPanel.StockBajo => db.Productos.Where(Producto.InventarioBajo),
            FiltroDelPanel.SinImagen => db.Productos.Where(Producto.SinImagen),
            _ => throw new ArgumentOutOfRangeException(nameof(filtro)),
        };
        if (busqueda.Length > 0)
        {
            encontrados = encontrados.Where(producto =>
                EF.Functions.Unaccent(producto.Nombre).ToLower().Contains(EF.Functions.Unaccent(busqueda).ToLower())
                || producto.Sku.Contains(busqueda.ToUpper()));
        }

        return PaginarAsync(encontrados, numero, cancelacion);
    }

    public async Task<ResumenDeProductos> ResumirAsync(CancellationToken cancelacion) =>
        // Una sola consulta, para que las cuatro cifras sean del mismo momento.
        await db.Productos
            .GroupBy(_ => 1)
            .Select(todos => new ResumenDeProductos(
                todos.Count(),
                todos.AsQueryable().Count(Producto.VisibleEnTienda),
                todos.AsQueryable().Count(Producto.InventarioBajo),
                todos.AsQueryable().Count(Producto.SinImagen)))
            // Sin productos no hay ningún grupo.
            .SingleOrDefaultAsync(cancelacion) ?? new(0, 0, 0, 0);

    public Task<Pagina<Producto>> ListarVisiblesEnTiendaAsync(
        int numero, Guid? categoriaId, CancellationToken cancelacion) =>
        PaginarAsync(FiltrarVisibles(categoriaId), numero, cancelacion);

    public async Task<IReadOnlyList<Producto>> ListarTodosLosVisiblesAsync(
        Guid? categoriaId, CancellationToken cancelacion) =>
        await FiltrarVisibles(categoriaId).AsNoTracking().ToListAsync(cancelacion);

    public async Task<IReadOnlyList<Producto>> ListarVisiblesAsync(
        IReadOnlyCollection<Guid> ids, CancellationToken cancelacion) =>
        await FiltrarVisibles(categoriaId: null).AsNoTracking()
            .Where(producto => ids.Contains(producto.Id))
            .ToListAsync(cancelacion);

    public async Task<IReadOnlyList<Producto>> ListarSimilaresAsync(
        Producto producto, int cantidad, CancellationToken cancelacion) =>
        await db.Productos.AsNoTracking()
            .Where(Producto.VisibleEnTienda)
            .Where(otro => otro.CategoriaId == producto.CategoriaId && otro.Id != producto.Id)
            .OrderBy(otro => Math.Abs(otro.Precio - producto.Precio))
            .ThenBy(otro => otro.Id)
            .Take(cantidad)
            .ToListAsync(cancelacion);

    public async Task<IReadOnlyList<Producto>> BloquearAsync(Guid[] ids, CancellationToken cancelacion) =>
        await db.Productos
            // Siempre en el mismo orden: si no, dos compras podrían esperarse una a la otra para siempre.
            // xmin es la columna de Version y "*" no la incluye.
            .FromSql($"""SELECT *, xmin FROM "Productos" WHERE "Id" = ANY({ids}) ORDER BY "Id" FOR UPDATE""")
            .ToListAsync(cancelacion);

    public Task<Producto?> BuscarAsync(Guid id, CancellationToken cancelacion) =>
        db.Productos.SingleOrDefaultAsync(producto => producto.Id == id, cancelacion);

    public Task<Producto?> BuscarVisibleAsync(Guid id, CancellationToken cancelacion) =>
        db.Productos.AsNoTracking()
            .Where(Producto.VisibleEnTienda)
            .SingleOrDefaultAsync(producto => producto.Id == id, cancelacion);

    public Task<bool> ExisteSkuAsync(string sku, CancellationToken cancelacion) =>
        db.Productos.AnyAsync(producto => producto.Sku == sku, cancelacion);

    public Task<long> TomarNumeroDeSkuAsync(CancellationToken cancelacion) =>
        db.Database.SqlQuery<long>($"""SELECT nextval('"NumerosDeSku"') AS "Value" """).SingleAsync(cancelacion);

    public void Agregar(Producto producto) => db.Add(producto);

    public async Task GuardarAsync(CambioDelPanel? cambio, CancellationToken cancelacion)
    {
        if (cambio is not null)
        {
            db.Add(cambio);
        }

        try
        {
            await db.SaveChangesAsync(cancelacion);
        }
        catch (DbUpdateConcurrencyException error)
        {
            throw ConflictoException.EdicionSimultanea(error);
        }
        // Se pregunta a la base y no antes de guardar: entre la consulta y el guardado, otra petición
        // podría usar el mismo SKU.
        catch (DbUpdateException error) when (error.InnerException is PostgresException
        {
            SqlState: PostgresErrorCodes.UniqueViolation,
            ConstraintName: ProductoConfiguration.IndiceDeSku,
        })
        {
            throw new ConflictoException("Ya existe un producto con ese SKU.", error);
        }
        catch (DbUpdateException error) when (error.InnerException is PostgresException
        {
            ConstraintName: ProductoConfiguration.LlaveDeCategoria,
        })
        {
            throw new ConflictoException("La categoría elegida ya no existe. Elige otra.", error);
        }
    }

    private IQueryable<Producto> FiltrarVisibles(Guid? categoriaId)
    {
        var visibles = db.Productos.Where(Producto.VisibleEnTienda);
        return categoriaId is null ? visibles : visibles.Where(producto => producto.CategoriaId == categoriaId);
    }

    private static async Task<Pagina<Producto>> PaginarAsync(
        IQueryable<Producto> productos, int numero, CancellationToken cancelacion)
    {
        var elementos = await productos.AsNoTracking()
            // Orden del español: sin esto, "Ábaco" quedaría después de "Zapato".
            .OrderBy(producto => EF.Functions.Collate(producto.Nombre, "es-x-icu"))
            .ThenBy(producto => producto.Id)
            .Skip((numero - 1) * Pagina<Producto>.Tamano)
            .Take(Pagina<Producto>.Tamano)
            .ToListAsync(cancelacion);

        return new(elementos, numero, await productos.CountAsync(cancelacion));
    }
}
