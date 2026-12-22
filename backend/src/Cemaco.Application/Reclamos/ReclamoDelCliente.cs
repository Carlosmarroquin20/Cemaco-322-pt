using Cemaco.Domain;

namespace Cemaco.Application.Reclamos;

/// <summary>No dice quién lo atendió: ese dato es del personal.</summary>
public sealed record ReclamoDelCliente(
    Guid Id,
    long Numero,
    Guid PedidoId,
    long NumeroDePedido,
    MotivoDeReclamo Motivo,
    string Descripcion,
    DateTimeOffset CreadoEn,
    EstadoDeReclamo Estado,
    string? Respuesta,
    DateTimeOffset? AtendidoEn)
{
    public static ReclamoDelCliente De(ReclamoConPedido fila) => new(
        fila.Reclamo.Id,
        fila.Reclamo.Numero,
        fila.Reclamo.PedidoId,
        fila.NumeroDePedido,
        fila.Reclamo.Motivo,
        fila.Reclamo.Descripcion,
        fila.Reclamo.CreadoEn,
        fila.Reclamo.Estado,
        fila.Reclamo.Respuesta,
        fila.Reclamo.AtendidoEn);
}
