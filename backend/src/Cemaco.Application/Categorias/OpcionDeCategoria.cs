using Cemaco.Domain;

namespace Cemaco.Application.Categorias;

/// <summary>Lo necesario para elegirla o filtrar por ella. La ven el panel y la tienda.</summary>
public sealed record OpcionDeCategoria(Guid Id, string Nombre)
{
    public static OpcionDeCategoria De(Categoria categoria) => new(categoria.Id, categoria.Nombre);
}
