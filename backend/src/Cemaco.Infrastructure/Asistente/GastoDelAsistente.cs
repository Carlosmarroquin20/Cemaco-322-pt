namespace Cemaco.Infrastructure.Asistente;

/// <summary>Lo que se pagó al proveedor del modelo en un día. Solo montos: el contenido del chat no se guarda.</summary>
internal sealed class GastoDelAsistente
{
    public DateOnly Dia { get; init; }

    public decimal Dolares { get; init; }
}
