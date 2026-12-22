using Cemaco.Application;
using Cemaco.Application.Reclamos;
using Cemaco.Domain;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace Cemaco.Infrastructure.Reclamos;

internal sealed class ReclamoRepository(CemacoDbContext db) : IReclamoRepository
{
    public async Task<Pagina<ReclamoConPedido>> ListarAsync(
        int numero, Guid? clienteId, EstadoDeReclamo? estado, CancellationToken cancelacion)
    {
        var filas =
            from reclamo in db.Set<Reclamo>().AsNoTracking()
            join pedido in db.Set<Pedido>() on reclamo.PedidoId equals pedido.Id
            where clienteId == null || pedido.ClienteId == clienteId
            where estado == null || reclamo.Estado == estado
            orderby reclamo.Numero descending
            select new ReclamoConPedido(reclamo, pedido.Numero, pedido.Recibe);

        var elementos = await filas
            .Skip((numero - 1) * Pagina<ReclamoConPedido>.Tamano)
            .Take(Pagina<ReclamoConPedido>.Tamano)
            .ToListAsync(cancelacion);
        return new(elementos, numero, await filas.CountAsync(cancelacion));
    }

    public Task<ReclamoConPedido?> BuscarAsync(Guid id, CancellationToken cancelacion) =>
        (from reclamo in db.Set<Reclamo>()
         join pedido in db.Set<Pedido>() on reclamo.PedidoId equals pedido.Id
         where reclamo.Id == id
         select new ReclamoConPedido(reclamo, pedido.Numero, pedido.Recibe))
        .SingleOrDefaultAsync(cancelacion);

    public void Agregar(Reclamo reclamo) => db.Add(reclamo);

    public async Task GuardarAsync(CancellationToken cancelacion)
    {
        try
        {
            await db.SaveChangesAsync(cancelacion);
        }
        catch (DbUpdateConcurrencyException error)
        {
            throw new ConflictoException("Otra persona ya atendió este reclamo. Revisa en qué estado está.", error);
        }
        catch (DbUpdateException error) when (error.InnerException is PostgresException
        {
            SqlState: PostgresErrorCodes.UniqueViolation,
            ConstraintName: ReclamoConfiguration.IndiceDeUnoSinCerrar,
        })
        {
            throw new ConflictoException("Este pedido ya tiene un reclamo sin cerrar. Míralo en Mis reclamos.", error);
        }
    }
}
