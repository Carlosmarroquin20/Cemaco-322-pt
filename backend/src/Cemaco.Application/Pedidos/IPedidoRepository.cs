using Cemaco.Domain;

namespace Cemaco.Application.Pedidos;

public interface IPedidoRepository
{
    /// <summary>Guarda todo lo que cambie la acción, o nada si falla.</summary>
    Task<T> EnTransaccionAsync<T>(Func<Task<T>> accion, CancellationToken cancelacion);

    /// <summary>Solo entre los de ese cliente: el de otro responde igual que uno que no existe.</summary>
    Task<Pedido?> BuscarAsync(Guid clienteId, Guid id, CancellationToken cancelacion);

    Task<Pedido?> BuscarPorIntentoAsync(Guid clienteId, Guid intento, CancellationToken cancelacion);

    /// <summary>Del más reciente al más antiguo. Sin cliente trae los de todos; sin estado, los de cualquiera.</summary>
    Task<Pagina<PedidoEnLista>> ListarAsync(
        int numero, Guid? clienteId, EstadoDePedido? estado, CancellationToken cancelacion);

    /// <summary>De cualquier cliente: solo para el panel.</summary>
    Task<Pedido?> BuscarParaElPanelAsync(Guid id, CancellationToken cancelacion);

    /// <summary>Nadie más puede cambiarlo hasta que termine la transacción.</summary>
    Task<Pedido?> BloquearAsync(Guid id, CancellationToken cancelacion);

    void Agregar(Pedido pedido);
}
