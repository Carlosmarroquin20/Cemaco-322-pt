using Cemaco.Domain;

namespace Cemaco.Application.Tarjetas;

public interface ITarjetaRepository
{
    Task<Tarjeta> BuscarPorClienteAsync(Guid clienteId, CancellationToken cancelacion);

    /// <summary>Nadie más puede cobrarle hasta que termine la transacción.</summary>
    Task<Tarjeta> BloquearPorClienteAsync(Guid clienteId, CancellationToken cancelacion);
}
