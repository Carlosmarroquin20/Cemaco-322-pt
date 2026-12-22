using Cemaco.Application;
using Cemaco.Application.Pedidos;
using Cemaco.Domain;
using Microsoft.EntityFrameworkCore;

namespace Cemaco.Infrastructure.Pedidos;

internal sealed class PedidoRepository(CemacoDbContext db) : IPedidoRepository
{
    public async Task<T> EnTransaccionAsync<T>(Func<Task<T>> accion, CancellationToken cancelacion)
    {
        // Si algo falla antes de confirmar, al cerrarse se deshace todo.
        await using var transaccion = await db.Database.BeginTransactionAsync(cancelacion);
        var resultado = await accion();
        await db.SaveChangesAsync(cancelacion);
        await transaccion.CommitAsync(cancelacion);
        return resultado;
    }

    public Task<Pedido?> BuscarAsync(Guid clienteId, Guid id, CancellationToken cancelacion) =>
        db.Set<Pedido>().AsNoTracking()
            .SingleOrDefaultAsync(pedido => pedido.ClienteId == clienteId && pedido.Id == id, cancelacion);

    public Task<Pedido?> BuscarPorIntentoAsync(Guid clienteId, Guid intento, CancellationToken cancelacion) =>
        db.Set<Pedido>().AsNoTracking()
            .SingleOrDefaultAsync(pedido => pedido.ClienteId == clienteId && pedido.Intento == intento, cancelacion);

    public async Task<Pagina<PedidoEnLista>> ListarAsync(
        int numero, Guid? clienteId, EstadoDePedido? estado, CancellationToken cancelacion)
    {
        IQueryable<Pedido> pedidos = db.Set<Pedido>();
        if (clienteId is not null)
        {
            pedidos = pedidos.Where(pedido => pedido.ClienteId == clienteId);
        }

        if (estado is not null)
        {
            pedidos = pedidos.Where(pedido => pedido.Estado == estado);
        }

        var elementos = await pedidos
            .OrderByDescending(pedido => pedido.Numero)
            .Skip((numero - 1) * Pagina<PedidoEnLista>.Tamano)
            .Take(Pagina<PedidoEnLista>.Tamano)
            // Solo lo que muestra la lista: sin esto, vendrían también los productos y el historial de cada pedido.
            .Select(pedido => new PedidoEnLista(
                pedido.Id,
                pedido.Numero,
                pedido.CreadoEn,
                pedido.Recibe,
                pedido.Tienda,
                pedido.Total,
                pedido.Estado))
            .ToListAsync(cancelacion);
        return new(elementos, numero, await pedidos.CountAsync(cancelacion));
    }

    public Task<Pedido?> BuscarParaElPanelAsync(Guid id, CancellationToken cancelacion) =>
        db.Set<Pedido>().AsNoTracking().SingleOrDefaultAsync(pedido => pedido.Id == id, cancelacion);

    public async Task<Pedido?> BloquearAsync(Guid id, CancellationToken cancelacion)
    {
        // En dos pasos: una sola consulta que espera el bloqueo traería el historial de antes de esperar.
        await db.Database.ExecuteSqlAsync($"""SELECT 1 FROM "Pedidos" WHERE "Id" = {id} FOR UPDATE""", cancelacion);
        return await db.Set<Pedido>().SingleOrDefaultAsync(pedido => pedido.Id == id, cancelacion);
    }

    public void Agregar(Pedido pedido) => db.Add(pedido);
}
