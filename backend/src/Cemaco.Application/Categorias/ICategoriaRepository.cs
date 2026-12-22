using Cemaco.Domain;

namespace Cemaco.Application.Categorias;

public interface ICategoriaRepository
{
    Task<IReadOnlyList<Categoria>> ListarAsync(CancellationToken cancelacion);

    Task<Categoria?> BuscarAsync(Guid id, CancellationToken cancelacion);

    void Agregar(Categoria categoria);

    void Quitar(Categoria categoria);

    /// <summary>Guarda la categoría y su registro en el historial: los dos o ninguno.</summary>
    /// <param name="cambio">Nulo si al final nada cambió.</param>
    /// <param name="cancelacion">Detiene el guardado si quien lo pidió ya no espera.</param>
    /// <exception cref="ConflictoException">
    /// El nombre ya existe, la categoría que se elimina tiene productos u otra persona ya la eliminó.
    /// </exception>
    Task GuardarAsync(CambioDelPanel? cambio, CancellationToken cancelacion);
}
