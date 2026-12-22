using Cemaco.Application;
using Cemaco.Application.Historial;
using Cemaco.Domain;
using Microsoft.EntityFrameworkCore;

namespace Cemaco.Infrastructure.Historial;

internal sealed class HistorialRepository(CemacoDbContext db) : IHistorialRepository
{
    public async Task<Pagina<CambioDelPanel>> ListarAsync(int numero, Guid? elementoId, CancellationToken cancelacion)
    {
        IQueryable<CambioDelPanel> cambios = db.Set<CambioDelPanel>();
        if (elementoId is not null)
        {
            cambios = cambios.Where(cambio => cambio.ElementoId == elementoId);
        }

        var elementos = await cambios.AsNoTracking()
            .OrderByDescending(cambio => cambio.Id)
            .Skip((numero - 1) * Pagina<CambioDelPanel>.Tamano)
            .Take(Pagina<CambioDelPanel>.Tamano)
            .ToListAsync(cancelacion);

        return new(elementos, numero, await cambios.CountAsync(cancelacion));
    }
}
