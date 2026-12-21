namespace Cemaco.Application.Asistente;

public interface IGastoDelAsistenteRepository
{
    Task<decimal> TotalDelDiaAsync(DateOnly dia, CancellationToken cancelacion);

    /// <summary>Suma de forma atómica: dos respuestas a la vez no se pisan.</summary>
    Task SumarAsync(DateOnly dia, decimal dolares, CancellationToken cancelacion);
}
