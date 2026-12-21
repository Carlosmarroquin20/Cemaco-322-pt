using Cemaco.Domain;

namespace Cemaco.Application.Pedidos;

public interface IPedidoRepository
{
    /// <summary>Guarda todo lo que cambie la acción, o nada si falla.</summary>
    Task<Pedido> EnTransaccionAsync(Func<Task<Pedido>> accion, CancellationToken cancelacion);

    /// <summary>Solo entre los de ese cliente: el de otro responde igual que uno que no existe.</summary>
    Task<Pedido?> BuscarAsync(Guid clienteId, Guid id, CancellationToken cancelacion);

    Task<Pedido?> BuscarPorIntentoAsync(Guid clienteId, Guid intento, CancellationToken cancelacion);

    void Agregar(Pedido pedido);
}
