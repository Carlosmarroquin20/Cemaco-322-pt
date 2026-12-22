using Cemaco.Application.Pedidos;
using Cemaco.Domain;

namespace Cemaco.Application.Reclamos;

public sealed class ReclamoService(IReclamoRepository reclamos, IPedidoRepository pedidos, TimeProvider reloj)
{
    /// <returns>Nulo si ese cliente no tiene ese pedido.</returns>
    /// <exception cref="ConflictoException">El pedido ya tiene un reclamo sin cerrar.</exception>
    public async Task<ReclamoDelCliente?> AbrirAsync(
        Guid clienteId, Guid pedidoId, DatosDeReclamo datos, CancellationToken cancelacion)
    {
        if (await pedidos.BuscarAsync(clienteId, pedidoId, cancelacion) is not { } pedido)
        {
            return null;
        }

        var reclamo = new Reclamo(pedido.Id, datos, reloj.GetUtcNow());
        reclamos.Agregar(reclamo);
        await reclamos.GuardarAsync(cancelacion);
        return ReclamoDelCliente.De(new(reclamo, pedido.Numero, pedido.Recibe));
    }

    public async Task<Pagina<ReclamoDelCliente>> ListarDelClienteAsync(
        Guid clienteId, int numero, CancellationToken cancelacion)
    {
        var pagina = await reclamos.ListarAsync(numero, clienteId, estado: null, cancelacion);
        return new([.. pagina.Elementos.Select(ReclamoDelCliente.De)], pagina.Numero, pagina.Total);
    }

    /// <summary>Los de todos los clientes: solo para el panel.</summary>
    public async Task<Pagina<ReclamoDelPanel>> ListarAsync(
        int numero, EstadoDeReclamo? estado, CancellationToken cancelacion)
    {
        var pagina = await reclamos.ListarAsync(numero, clienteId: null, estado, cancelacion);
        return new([.. pagina.Elementos.Select(ReclamoDelPanel.De)], pagina.Numero, pagina.Total);
    }

    public async Task<ReclamoDelPanel?> BuscarAsync(Guid id, CancellationToken cancelacion) =>
        await reclamos.BuscarAsync(id, cancelacion) is { } fila ? ReclamoDelPanel.De(fila) : null;

    /// <exception cref="ConflictoException">Otra persona ya lo atendió.</exception>
    public Task<ReclamoDelPanel?> RevisarAsync(Guid id, string responsable, CancellationToken cancelacion) =>
        CambiarAsync(id, reclamo => reclamo.Revisar(responsable, reloj.GetUtcNow()), cancelacion);

    /// <exception cref="ConflictoException">Ya está cerrado.</exception>
    public Task<ReclamoDelPanel?> CerrarAsync(
        Guid id, RespuestaDeReclamo respuesta, string responsable, CancellationToken cancelacion) =>
        CambiarAsync(id, reclamo => reclamo.Cerrar(respuesta, responsable, reloj.GetUtcNow()), cancelacion);

    private async Task<ReclamoDelPanel?> CambiarAsync(
        Guid id, Action<Reclamo> cambio, CancellationToken cancelacion)
    {
        if (await reclamos.BuscarAsync(id, cancelacion) is not { } fila)
        {
            return null;
        }

        cambio(fila.Reclamo);
        await reclamos.GuardarAsync(cancelacion);
        return ReclamoDelPanel.De(fila);
    }
}
