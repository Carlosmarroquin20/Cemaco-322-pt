using Cemaco.Application.Productos;
using Cemaco.Application.Tarjetas;
using Cemaco.Domain;

namespace Cemaco.Application.Pedidos;

/// <summary>
/// Lo que el personal hace con los pedidos. Va aparte de <see cref="PedidoService"/> porque aquí se ven los de todos
/// los clientes.
/// </summary>
public sealed class SeguimientoService(
    IPedidoRepository pedidos, IProductoRepository productos, ITarjetaRepository tarjetas, TimeProvider reloj)
{
    public Task<Pagina<PedidoEnLista>> ListarAsync(
        int numero, EstadoDePedido? estado, CancellationToken cancelacion) =>
        pedidos.ListarAsync(numero, clienteId: null, estado, cancelacion);

    public async Task<PedidoDelPanel?> BuscarAsync(Guid id, CancellationToken cancelacion) =>
        await pedidos.BuscarParaElPanelAsync(id, cancelacion) is { } pedido ? PedidoDelPanel.De(pedido) : null;

    /// <exception cref="ConflictoException">No es el estado que sigue, o alguien ya lo cambió.</exception>
    public Task<PedidoDelPanel?> AvanzarAsync(
        Guid id, EstadoDePedido nuevo, string responsable, CancellationToken cancelacion) =>
        CambiarAsync(id, pedido =>
        {
            pedido.Avanzar(nuevo, responsable, reloj.GetUtcNow());
            return Task.CompletedTask;
        }, cancelacion);

    /// <summary>Cancela, devuelve el dinero y regresa los productos al inventario: todo o nada.</summary>
    /// <exception cref="ConflictoException">Ya salió de la tienda, se entregó o se canceló.</exception>
    public Task<PedidoDelPanel?> CancelarAsync(Guid id, string responsable, CancellationToken cancelacion) =>
        CambiarAsync(id, async pedido =>
        {
            pedido.Cancelar(responsable, reloj.GetUtcNow());

            // La tarjeta antes que los productos, igual que al pagar: en otro orden, un pago y una cancelación
            // podrían esperarse uno al otro para siempre.
            (await tarjetas.BloquearPorClienteAsync(pedido.ClienteId, cancelacion)).Reembolsar(pedido.Total);

            var cantidades = pedido.Lineas.ToDictionary(linea => linea.ProductoId, linea => linea.Cantidad);
            // Uno eliminado no viene en la lista: ya no se vende, así que no hay inventario que corregir.
            foreach (var producto in await productos.BloquearAsync([.. cantidades.Keys], cancelacion))
            {
                producto.Devolver(cantidades[producto.Id]);
            }
        }, cancelacion);

    private Task<PedidoDelPanel?> CambiarAsync(
        Guid id, Func<Pedido, Task> cambio, CancellationToken cancelacion) =>
        pedidos.EnTransaccionAsync(async () =>
        {
            if (await pedidos.BloquearAsync(id, cancelacion) is not { } pedido)
            {
                return null;
            }

            await cambio(pedido);
            return PedidoDelPanel.De(pedido);
        }, cancelacion);
}
