using Cemaco.Domain;

namespace Cemaco.Application.Historial;

/// <summary>
/// Solo lee. Cada cambio se guarda junto con su producto, su categoría o su usuario, para que no exista uno sin el otro.
/// </summary>
public interface IHistorialRepository
{
    /// <summary>Del más nuevo al más viejo.</summary>
    /// <param name="numero">Qué página.</param>
    /// <param name="elementoId">Un producto, una categoría o un usuario. Nulo trae los cambios de todos.</param>
    /// <param name="cancelacion">Detiene la consulta si quien la pidió ya no espera.</param>
    Task<Pagina<CambioDelPanel>> ListarAsync(int numero, Guid? elementoId, CancellationToken cancelacion);
}
