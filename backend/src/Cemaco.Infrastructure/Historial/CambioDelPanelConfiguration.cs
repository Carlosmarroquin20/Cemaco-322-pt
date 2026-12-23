using Cemaco.Domain;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Cemaco.Infrastructure.Historial;

internal sealed class CambioDelPanelConfiguration : IEntityTypeConfiguration<CambioDelPanel>
{
    public void Configure(EntityTypeBuilder<CambioDelPanel> cambio)
    {
        cambio.ToTable("CambiosDelPanel");
        cambio.Property(c => c.Id).UseIdentityAlwaysColumn();
        cambio.Property(c => c.Fecha).HasDefaultValueSql("now()");
        cambio.Property(c => c.Responsable).HasMaxLength(256);
        cambio.Property(c => c.Accion).HasConversion<string>().HasMaxLength(20);
        cambio.Property(c => c.Elemento).HasConversion<string>().HasMaxLength(20);
        // El de un usuario es su correo, que puede ser más largo que el nombre de un producto.
        cambio.Property(c => c.Nombre).HasMaxLength(256);
        // Sin llave foránea: una categoría se borra de verdad y su historial debe quedar.
        cambio.HasIndex(c => c.ElementoId);
    }
}
