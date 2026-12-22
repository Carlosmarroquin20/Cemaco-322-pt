using Cemaco.Application.Categorias;
using Cemaco.Domain;
using Cemaco.Infrastructure.Productos;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace Cemaco.Infrastructure.Categorias;

internal sealed class CategoriaRepository(CemacoDbContext db) : ICategoriaRepository
{
    public async Task<IReadOnlyList<Categoria>> ListarAsync(CancellationToken cancelacion) =>
        await db.Categorias.AsNoTracking().OrderBy(categoria => categoria.Nombre).ToListAsync(cancelacion);

    public Task<Categoria?> BuscarAsync(Guid id, CancellationToken cancelacion) =>
        db.Categorias.SingleOrDefaultAsync(categoria => categoria.Id == id, cancelacion);

    public void Agregar(Categoria categoria) => db.Add(categoria);

    public void Quitar(Categoria categoria) => db.Remove(categoria);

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
            throw new ConflictoException("Otra persona ya eliminó esta categoría.", error);
        }
        // Igual que con el SKU: solo la base puede decidirlo si llegan dos peticiones a la vez.
        catch (DbUpdateException error) when (error.InnerException is PostgresException
        {
            ConstraintName: CategoriaConfiguration.IndiceDeNombre,
        })
        {
            throw new ConflictoException("Ya existe una categoría con ese nombre.", error);
        }
        catch (DbUpdateException error) when (error.InnerException is PostgresException
        {
            ConstraintName: ProductoConfiguration.LlaveDeCategoria,
        })
        {
            throw new ConflictoException(
                "No se puede eliminar: tiene productos. También cuentan los eliminados, porque se conservan.", error);
        }
    }
}
