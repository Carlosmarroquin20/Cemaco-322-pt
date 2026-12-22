using Cemaco.Application.Carrito;
using Cemaco.Application.Productos;
using Cemaco.Application.Tarjetas;
using Cemaco.Domain;

namespace Cemaco.Application.Pedidos;

public sealed class PedidoService(
    IPedidoRepository pedidos,
    IProductoRepository productos,
    ITarjetaRepository tarjetas,
    TarjetaService tarjetaService,
    TimeProvider reloj)
{
    public static OpcionesDeEntrega OpcionesDeEntrega { get; } = new(Pedido.CostoADomicilio, Tienda.Todas);

    /// <summary>Cobra, crea el pedido y descuenta el inventario: todo o nada.</summary>
    /// <exception cref="PagoRechazadoException">La tarjeta no sirve o no tiene saldo.</exception>
    /// <exception cref="ConflictoException">Cambió el total o falta un producto. No se cobra.</exception>
    public async Task<PedidoDelCliente> PagarAsync(
        Guid clienteId, PedidoNuevo nuevo, CancellationToken cancelacion) =>
        PedidoDelCliente.De(await pedidos.EnTransaccionAsync(async () =>
        {
            // Bloquearla pone en fila los pagos de un cliente: el segundo ya encuentra el pedido del primero.
            var tarjeta = await tarjetas.BloquearPorClienteAsync(clienteId, cancelacion);
            if (await pedidos.BuscarPorIntentoAsync(clienteId, nuevo.Intento, cancelacion) is { } anterior)
            {
                return anterior;
            }

            tarjetaService.ExigirDatosCorrectos(tarjeta, nuevo.Tarjeta);
            var pedido = new Pedido(
                clienteId,
                nuevo.Intento,
                nuevo.Entrega,
                await VenderAsync(nuevo.Lineas, cancelacion),
                tarjeta.UltimosCuatro,
                reloj.GetUtcNow());
            if (pedido.Total != nuevo.Total)
            {
                throw new ConflictoException("El total cambió. Revísalo antes de pagar: no se cobró nada.");
            }

            tarjeta.Cobrar(pedido.Total);
            pedidos.Agregar(pedido);
            return pedido;
        }, cancelacion));

    public async Task<PedidoDelCliente?> BuscarAsync(Guid clienteId, Guid id, CancellationToken cancelacion) =>
        await pedidos.BuscarAsync(clienteId, id, cancelacion) is { } pedido ? PedidoDelCliente.De(pedido) : null;

    public Task<Pagina<PedidoEnLista>> ListarAsync(Guid clienteId, int numero, CancellationToken cancelacion) =>
        pedidos.ListarAsync(numero, clienteId, estado: null, cancelacion);

    private async Task<List<LineaDePedido>> VenderAsync(
        IReadOnlyList<LineaDeCarrito> lineas, CancellationToken cancelacion)
    {
        var unicas = CarritoService.QuitarRepetidos(lineas);
        var enVenta = (await productos.BloquearAsync([.. unicas.Select(linea => linea.ProductoId)], cancelacion))
            .Where(producto => producto.EsVisibleEnTienda())
            .ToDictionary(producto => producto.Id);

        return [.. unicas.Select(linea =>
        {
            if (!enVenta.TryGetValue(linea.ProductoId, out var producto))
            {
                throw new ConflictoException("Un producto de tu carrito ya no está disponible. No se cobró nada.");
            }

            producto.Vender(linea.Cantidad);
            return new LineaDePedido(producto.Id, producto.Nombre, producto.Precio, linea.Cantidad);
        })];
    }
}
