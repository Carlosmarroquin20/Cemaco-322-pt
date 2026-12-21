using System.ComponentModel.DataAnnotations;
using Cemaco.Application.Productos;

namespace Cemaco.Application.Carrito;

/// <summary>
/// El carrito vive en el navegador y solo dice qué productos y cuántos. El precio y la disponibilidad salen siempre de
/// aquí: lo guardado en el navegador lo puede cambiar cualquiera.
/// </summary>
public sealed class CarritoService(IProductoRepository productos)
{
    public const int CantidadMaxima = 10;
    public const int LineasMaximas = 50;

    /// <param name="revision">Llega validada: los límites están en sus atributos.</param>
    /// <param name="cancelacion"></param>
    public async Task<CarritoRevisado> RevisarAsync(RevisionDeCarrito revision, CancellationToken cancelacion)
    {
        var unicas = QuitarRepetidos(revision.Lineas);
        var visibles = (await productos.ListarVisiblesAsync([.. unicas.Select(linea => linea.ProductoId)], cancelacion))
            .ToDictionary(producto => producto.Id);

        var revisadas = unicas
            .Where(linea => visibles.ContainsKey(linea.ProductoId))
            .Select(linea => LineaRevisada.De(visibles[linea.ProductoId], linea.Cantidad))
            .ToList();
        var noDisponibles = unicas
            .Where(linea => !visibles.ContainsKey(linea.ProductoId))
            .Select(linea => linea.ProductoId)
            .ToList();
        return new(revisadas, noDisponibles, revisadas.Sum(linea => linea.Subtotal));
    }

    /// <summary>Si un producto viniera dos veces, se cobraría dos veces. Vale la primera.</summary>
    public static List<LineaDeCarrito> QuitarRepetidos(IReadOnlyList<LineaDeCarrito> lineas)
    {
        // Los atributos no revisan que un elemento de la lista sea null.
        if (lineas.Any(linea => linea is null))
        {
            throw new ValidationException("Hay un producto vacío en la lista.");
        }

        return [.. lineas.DistinctBy(linea => linea.ProductoId)];
    }
}
