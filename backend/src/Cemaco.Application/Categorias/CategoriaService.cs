using Cemaco.Domain;

namespace Cemaco.Application.Categorias;

public sealed class CategoriaService(ICategoriaRepository categorias)
{
    public async Task<IReadOnlyList<OpcionDeCategoria>> ListarCategoriasAsync(CancellationToken cancelacion) =>
        [.. (await categorias.ListarAsync(cancelacion)).Select(OpcionDeCategoria.De)];

    public async Task<OpcionDeCategoria> CrearCategoriaAsync(DatosDeCategoria datos, CancellationToken cancelacion)
    {
        var categoria = new Categoria(datos);
        categorias.Agregar(categoria);
        await categorias.GuardarAsync(cancelacion);
        return OpcionDeCategoria.De(categoria);
    }

    public async Task<OpcionDeCategoria?> ActualizarCategoriaAsync(
        Guid id, DatosDeCategoria datos, CancellationToken cancelacion)
    {
        var categoria = await categorias.BuscarAsync(id, cancelacion);
        if (categoria is null)
        {
            return null;
        }

        categoria.Actualizar(datos);
        await categorias.GuardarAsync(cancelacion);
        return OpcionDeCategoria.De(categoria);
    }

    public async Task<bool> EliminarCategoriaAsync(Guid id, CancellationToken cancelacion)
    {
        var categoria = await categorias.BuscarAsync(id, cancelacion);
        if (categoria is null)
        {
            return false;
        }

        categorias.Quitar(categoria);
        await categorias.GuardarAsync(cancelacion);
        return true;
    }
}
