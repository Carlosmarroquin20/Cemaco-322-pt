using Cemaco.Domain;

namespace Cemaco.Application.Categorias;

public sealed class CategoriaService(ICategoriaRepository categorias)
{
    public async Task<IReadOnlyList<OpcionDeCategoria>> ListarCategoriasAsync(CancellationToken cancelacion) =>
        [.. (await categorias.ListarAsync(cancelacion)).Select(OpcionDeCategoria.De)];

    public async Task<OpcionDeCategoria> CrearCategoriaAsync(
        DatosDeCategoria datos, string responsable, CancellationToken cancelacion)
    {
        var categoria = new Categoria(datos);
        categorias.Agregar(categoria);
        await categorias.GuardarAsync(
            CambioDelPanel.De(categoria, AccionDelPanel.Crear, responsable), cancelacion);
        return OpcionDeCategoria.De(categoria);
    }

    public async Task<OpcionDeCategoria?> ActualizarCategoriaAsync(
        Guid id, DatosDeCategoria datos, string responsable, CancellationToken cancelacion)
    {
        var categoria = await categorias.BuscarAsync(id, cancelacion);
        if (categoria is null)
        {
            return null;
        }

        var anterior = categoria.Nombre;
        categoria.Actualizar(datos);
        var cambio = categoria.Nombre == anterior
            ? null
            : CambioDelPanel.De(
                categoria, AccionDelPanel.Editar, responsable, $"Nombre: {anterior} → {categoria.Nombre}");
        await categorias.GuardarAsync(cambio, cancelacion);
        return OpcionDeCategoria.De(categoria);
    }

    public async Task<bool> EliminarCategoriaAsync(Guid id, string responsable, CancellationToken cancelacion)
    {
        var categoria = await categorias.BuscarAsync(id, cancelacion);
        if (categoria is null)
        {
            return false;
        }

        categorias.Quitar(categoria);
        await categorias.GuardarAsync(
            CambioDelPanel.De(categoria, AccionDelPanel.Eliminar, responsable), cancelacion);
        return true;
    }
}
