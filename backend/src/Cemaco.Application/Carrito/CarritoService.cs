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
        // Si un producto viniera dos veces, se cobraría dos veces. Vale la primera.
        var unicas = revision.Lineas.DistinctBy(linea => linea.ProductoId).ToList();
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
}
