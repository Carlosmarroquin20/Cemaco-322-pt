using Cemaco.Domain;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Cemaco.Infrastructure.Productos;

internal sealed class ProductoConfiguration : IEntityTypeConfiguration<Producto>
{
    public const string IndiceDeSku = "IX_Productos_Sku";
    public const string IndiceDeVisibles = "IX_Productos_Visibles";
    public const string LlaveDeCategoria = "FK_Productos_Categorias_CategoriaId";

    public void Configure(EntityTypeBuilder<Producto> producto)
    {
        producto.ToTable("Productos", tabla =>
        {
            // Segunda barrera: protege los datos aunque un cambio no pase por la entidad.
            tabla.HasCheckConstraint("CK_Productos_Precio", "\"Precio\" > 0");
            tabla.HasCheckConstraint("CK_Productos_Inventario", "\"Inventario\" >= 0");
            tabla.HasCheckConstraint("CK_Productos_Imagenes", $"cardinality(\"Imagenes\") <= {Producto.ImagenesMaximas}");
        });

        producto.Property(p => p.Id).ValueGeneratedNever();
        producto.Property(p => p.Nombre).HasMaxLength(DatosDeProducto.NombreMaximo);
        producto.Property(p => p.Descripcion).HasMaxLength(DatosDeProducto.DescripcionMaxima);
        producto.Property(p => p.Precio).HasPrecision(8, 2);
        producto.Property(p => p.Sku).HasMaxLength(DatosDeProducto.SkuMaximo);
        producto.HasOne<Categoria>().WithMany().HasForeignKey(p => p.CategoriaId)
            .HasConstraintName(LlaveDeCategoria)
            .OnDelete(DeleteBehavior.Restrict);
        // Hay que declararla: EF Core ignora las propiedades que no se pueden asignar.
        producto.PrimitiveCollection(p => p.Imagenes);
        producto.Property(p => p.Version).IsRowVersion();

        // Conserva el índice completo para la llave foránea al intentar eliminar una categoría.
        producto.HasIndex(p => p.CategoriaId);
        // Los eliminados no cuentan, así que su SKU se puede volver a usar.
        producto.HasIndex(p => p.Sku).HasDatabaseName(IndiceDeSku).IsUnique().HasFilter("NOT \"Eliminado\"");
        // Solo los publicados: acelera el catálogo público y los productos similares.
        producto.HasIndex(p => new { p.CategoriaId, p.Precio, p.Id })
            .HasDatabaseName(IndiceDeVisibles)
            .HasFilter($"NOT \"Eliminado\" AND \"Inventario\" > {Producto.InventarioOculto} AND cardinality(\"Imagenes\") > 0");
        producto.HasQueryFilter(p => !p.Eliminado);
    }
}
