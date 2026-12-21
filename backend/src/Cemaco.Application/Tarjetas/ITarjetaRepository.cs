using Cemaco.Domain;

namespace Cemaco.Application.Tarjetas;

public interface ITarjetaRepository
{
    Task<Tarjeta> BuscarPorClienteAsync(Guid clienteId, CancellationToken cancelacion);
}
