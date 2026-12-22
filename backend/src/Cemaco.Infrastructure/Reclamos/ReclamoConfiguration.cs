using Cemaco.Domain;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Cemaco.Infrastructure.Reclamos;

internal sealed class ReclamoConfiguration : IEntityTypeConfiguration<Reclamo>
{
    public const string IndiceDeUnoSinCerrar = "IX_Reclamos_PedidoId_SinCerrar";

    public void Configure(EntityTypeBuilder<Reclamo> reclamo)
    {
        reclamo.ToTable("Reclamos", tabla =>
            tabla.HasCheckConstraint("CK_Reclamos_Respuesta", "(\"Estado\" = 'Cerrado') = (\"Respuesta\" IS NOT NULL)"));

        reclamo.Property(r => r.Id).ValueGeneratedNever();
        reclamo.Property(r => r.Numero).UseIdentityAlwaysColumn();
        reclamo.Property(r => r.Motivo).HasConversion<string>().HasMaxLength(20);
        reclamo.Property(r => r.Descripcion).HasMaxLength(DatosDeReclamo.DescripcionMaxima);
        reclamo.Property(r => r.Estado).HasConversion<string>().HasMaxLength(20);
        reclamo.Property(r => r.Respuesta).HasMaxLength(RespuestaDeReclamo.Maximo);
        reclamo.Property(r => r.Responsable).HasMaxLength(256);
        // Si dos personas lo atienden a la vez, la segunda recibe un aviso en lugar de borrar lo de la primera.
        reclamo.Property<uint>("Version").IsRowVersion();
        reclamo.HasOne<Pedido>().WithMany().HasForeignKey(r => r.PedidoId).OnDelete(DeleteBehavior.Restrict);
        reclamo.HasIndex(r => r.Numero).IsUnique();
        reclamo.HasIndex(r => r.PedidoId);
        // Lo revisa la base: dos peticiones a la vez no logran abrir dos.
        reclamo.HasIndex(r => r.PedidoId, IndiceDeUnoSinCerrar).IsUnique().HasFilter("\"Estado\" <> 'Cerrado'");
    }
}
