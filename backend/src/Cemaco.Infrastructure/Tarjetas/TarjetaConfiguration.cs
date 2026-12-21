using Cemaco.Domain;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Cemaco.Infrastructure.Tarjetas;

internal sealed class TarjetaConfiguration : IEntityTypeConfiguration<Tarjeta>
{
    public void Configure(EntityTypeBuilder<Tarjeta> tarjeta)
    {
        tarjeta.ToTable("Tarjetas", tabla =>
            tabla.HasCheckConstraint("CK_Tarjetas_Saldo", "\"Saldo\" >= 0"));
        // El dueño es la llave: la base no permite dos tarjetas para el mismo cliente.
        tarjeta.HasKey(t => t.ClienteId);
        tarjeta.Property(t => t.ClienteId).ValueGeneratedNever();
        tarjeta.Property(t => t.UltimosCuatro).HasMaxLength(4);
        tarjeta.Property(t => t.Saldo).HasPrecision(12, 2);
    }
}
