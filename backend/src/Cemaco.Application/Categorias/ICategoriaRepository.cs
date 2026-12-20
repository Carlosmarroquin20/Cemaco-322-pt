using Cemaco.Domain;

namespace Cemaco.Application.Categorias;

public interface ICategoriaRepository
{
    Task<IReadOnlyList<Categoria>> ListarAsync(CancellationToken cancelacion);

    Task<Categoria?> BuscarAsync(Guid id, CancellationToken cancelacion);

    void Agregar(Categoria categoria);

    void Quitar(Categoria categoria);

    /// <exception cref="ConflictoException">
    /// El nombre ya existe, la categoría que se elimina tiene productos u otra persona ya la eliminó.
    /// </exception>
    Task GuardarAsync(CancellationToken cancelacion);
}
