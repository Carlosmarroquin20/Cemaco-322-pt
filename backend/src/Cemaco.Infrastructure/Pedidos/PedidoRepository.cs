using Cemaco.Application.Pedidos;
using Cemaco.Domain;
using Microsoft.EntityFrameworkCore;

namespace Cemaco.Infrastructure.Pedidos;

internal sealed class PedidoRepository(CemacoDbContext db) : IPedidoRepository
{
    public async Task<Pedido> EnTransaccionAsync(Func<Task<Pedido>> accion, CancellationToken cancelacion)
    {
        // Si algo falla antes de confirmar, al cerrarse se deshace todo.
        await using var transaccion = await db.Database.BeginTransactionAsync(cancelacion);
        var pedido = await accion();
        await db.SaveChangesAsync(cancelacion);
        await transaccion.CommitAsync(cancelacion);
        return pedido;
    }

    public Task<Pedido?> BuscarAsync(Guid clienteId, Guid id, CancellationToken cancelacion) =>
        db.Set<Pedido>().AsNoTracking()
            .SingleOrDefaultAsync(pedido => pedido.ClienteId == clienteId && pedido.Id == id, cancelacion);

    public Task<Pedido?> BuscarPorIntentoAsync(Guid clienteId, Guid intento, CancellationToken cancelacion) =>
        db.Set<Pedido>().AsNoTracking()
            .SingleOrDefaultAsync(pedido => pedido.ClienteId == clienteId && pedido.Intento == intento, cancelacion);

    public void Agregar(Pedido pedido) => db.Add(pedido);
}
