using Cemaco.Domain;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Cemaco.Infrastructure.Categorias;

internal sealed class CategoriaConfiguration : IEntityTypeConfiguration<Categoria>
{
    public const string IndiceDeNombre = "IX_Categorias_Nombre";

    /// <summary>Para esta comparación, "Jardin" y "jardín" son el mismo texto. La ñ sigue siendo otra letra.</summary>
    public const string SinMayusculasNiTildes = "sin_mayusculas_ni_tildes";

    public void Configure(EntityTypeBuilder<Categoria> categoria)
    {
        categoria.ToTable("Categorias");
        categoria.Property(c => c.Id).ValueGeneratedNever();
        categoria.Property(c => c.Nombre)
            .HasMaxLength(DatosDeCategoria.NombreMaximo)
            .UseCollation(SinMayusculasNiTildes);
        categoria.HasIndex(c => c.Nombre).HasDatabaseName(IndiceDeNombre).IsUnique();
    }
}
