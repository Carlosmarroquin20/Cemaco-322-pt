using Cemaco.Domain;

namespace Cemaco.Application.Reclamos;

public interface IReclamoRepository
{
    /// <summary>Del más reciente al más antiguo. Sin cliente trae los de todos; sin estado, los de cualquiera.</summary>
    Task<Pagina<ReclamoConPedido>> ListarAsync(
        int numero, Guid? clienteId, EstadoDeReclamo? estado, CancellationToken cancelacion);

    /// <summary>De cualquier cliente: solo para el panel.</summary>
    Task<ReclamoConPedido?> BuscarAsync(Guid id, CancellationToken cancelacion);

    void Agregar(Reclamo reclamo);

    /// <exception cref="ConflictoException">
    /// El pedido ya tiene un reclamo sin cerrar, u otra persona atendió este al mismo tiempo.
    /// </exception>
    Task GuardarAsync(CancellationToken cancelacion);
}

/// <summary>El reclamo y lo que se muestra de su pedido.</summary>
public sealed record ReclamoConPedido(Reclamo Reclamo, long NumeroDePedido, string Recibe);
