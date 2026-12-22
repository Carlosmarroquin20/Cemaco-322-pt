using Cemaco.Domain;

namespace Cemaco.Application.Reclamos;

public sealed record ReclamoDelPanel(
    Guid Id,
    long Numero,
    Guid PedidoId,
    long NumeroDePedido,
    string Recibe,
    MotivoDeReclamo Motivo,
    string Descripcion,
    DateTimeOffset CreadoEn,
    EstadoDeReclamo Estado,
    string? Respuesta,
    string? Responsable,
    DateTimeOffset? AtendidoEn)
{
    public static ReclamoDelPanel De(ReclamoConPedido fila) => new(
        fila.Reclamo.Id,
        fila.Reclamo.Numero,
        fila.Reclamo.PedidoId,
        fila.NumeroDePedido,
        fila.Recibe,
        fila.Reclamo.Motivo,
        fila.Reclamo.Descripcion,
        fila.Reclamo.CreadoEn,
        fila.Reclamo.Estado,
        fila.Reclamo.Respuesta,
        fila.Reclamo.Responsable,
        fila.Reclamo.AtendidoEn);
}
