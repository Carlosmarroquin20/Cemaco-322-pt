using Cemaco.Application.Productos;
using Cemaco.Domain;
using Cemaco.Infrastructure;
using Microsoft.Extensions.DependencyInjection;

namespace Cemaco.Tests;

/// <summary>Crea productos directo en la base, sin pasar por el panel.</summary>
internal static class ProductosDePrueba
{
    public static async Task<Producto> CrearProductoAsync(
        this ApiConBase api,
        int inventario = 6,
        bool conImagen = true,
        bool eliminado = false,
        Guid? categoria = null,
        decimal precio = 159.99m,
        string? nombre = null)
    {
        var producto = new Producto(ProductoTests.Datos with
        {
            Sku = $"T-{Guid.NewGuid():N}"[..20],
            Inventario = inventario,
            CategoriaId = categoria ?? CategoriasIniciales.OllasYSartenes,
            Precio = precio,
            Nombre = nombre ?? ProductoTests.Datos.Nombre,
        });
        if (conImagen)
        {
            producto.AgregarImagen(Guid.NewGuid());
            producto.AgregarImagen(Guid.NewGuid());
        }

        if (eliminado)
        {
            producto.Eliminar();
        }

        using var scope = api.Services.CreateScope();
        foreach (var imagen in producto.Imagenes)
        {
            await scope.ServiceProvider.GetRequiredService<IImagenStorage>()
                .GuardarAsync(imagen, new(ImagenDePrueba.Crear(40), ImagenDePrueba.Crear(20)), TestContext.Current.CancellationToken);
        }

        var db = scope.ServiceProvider.GetRequiredService<CemacoDbContext>();
        db.Add(producto);
        await db.SaveChangesAsync(TestContext.Current.CancellationToken);
        return producto;
    }
}
