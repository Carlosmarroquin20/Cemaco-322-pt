using Cemaco.Domain;

namespace Cemaco.Application.Productos;

public sealed class ImagenService(
    IProductoRepository productos, IConversorDeImagenes conversor, IImagenStorage storage)
{
    public async Task<ProductoDelPanel?> AgregarImagenAsync(
        Guid productoId, uint version, byte[] original, string responsable, CancellationToken cancelacion)
    {
        var producto = await productos.BuscarAsync(productoId, cancelacion);
        if (producto is null)
        {
            return null;
        }

        producto.ExigirVersion(version);
        // Al azar y no por fecha, como el id del producto: así no se puede deducir.
        var imagenId = Guid.NewGuid();
        // Primero la regla de seis imágenes: convertir es lo más costoso.
        producto.AgregarImagen(imagenId);
        var imagen = await conversor.ConvertirAsync(original, cancelacion);

        try
        {
            await storage.GuardarAsync(imagenId, imagen, cancelacion);
            // Sin cancelación: si se interrumpiera aquí, no se sabría si la base llegó a guardar.
            await productos.GuardarAsync(
                CambioDelPanel.De(producto, AccionDelPanel.Editar, responsable, "Imagen agregada"),
                CancellationToken.None);
        }
        catch
        {
            await storage.BorrarAsync(imagenId);
            throw;
        }

        return ProductoDelPanel.De(producto);
    }

    public async Task<ProductoDelPanel?> OrdenarImagenesAsync(
        Guid productoId,
        uint version,
        IReadOnlyCollection<Guid> orden,
        string responsable,
        CancellationToken cancelacion)
    {
        var producto = await productos.BuscarAsync(productoId, cancelacion);
        if (producto is null)
        {
            return null;
        }

        producto.ExigirVersion(version);
        var yaEstabanAsi = producto.Imagenes.SequenceEqual(orden);
        producto.OrdenarImagenes(orden);
        await productos.GuardarAsync(
            yaEstabanAsi
                ? null
                : CambioDelPanel.De(producto, AccionDelPanel.Editar, responsable, "Orden de las imágenes"),
            cancelacion);
        return ProductoDelPanel.De(producto);
    }

    public async Task<ProductoDelPanel?> QuitarImagenAsync(
        Guid productoId, uint version, Guid imagenId, string responsable, CancellationToken cancelacion)
    {
        var producto = await productos.BuscarAsync(productoId, cancelacion);
        if (producto is null)
        {
            return null;
        }

        producto.ExigirVersion(version);
        if (!producto.QuitarImagen(imagenId))
        {
            return null;
        }

        // Primero la base: al revés, un fallo dejaría el producto con una imagen que no existe.
        await productos.GuardarAsync(
            CambioDelPanel.De(producto, AccionDelPanel.Editar, responsable, "Imagen eliminada"), cancelacion);
        await storage.BorrarAsync(imagenId);
        return ProductoDelPanel.De(producto);
    }

    public async Task<Stream?> AbrirImagenAsync(
        Guid productoId, Guid imagenId, bool miniatura, CancellationToken cancelacion) =>
        await AbrirAsync(await productos.BuscarAsync(productoId, cancelacion), imagenId, miniatura, cancelacion);

    /// <summary>Para quien no tiene sesión: la de un producto sin publicar es como si no existiera.</summary>
    public async Task<Stream?> AbrirImagenPublicadaAsync(
        Guid productoId, Guid imagenId, bool miniatura, CancellationToken cancelacion) =>
        await AbrirAsync(await productos.BuscarVisibleAsync(productoId, cancelacion), imagenId, miniatura, cancelacion);

    private async Task<Stream?> AbrirAsync(
        Producto? producto, Guid imagenId, bool miniatura, CancellationToken cancelacion) =>
        producto?.Imagenes.Contains(imagenId) == true
            ? await storage.AbrirAsync(imagenId, miniatura, cancelacion)
            : null;
}
