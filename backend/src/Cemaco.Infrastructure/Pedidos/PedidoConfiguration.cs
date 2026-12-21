using Cemaco.Domain;
using Cemaco.Infrastructure.Clientes;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Cemaco.Infrastructure.Pedidos;

internal sealed class PedidoConfiguration : IEntityTypeConfiguration<Pedido>
{
    public void Configure(EntityTypeBuilder<Pedido> pedido)
    {
        pedido.ToTable("Pedidos", tabla =>
            tabla.HasCheckConstraint("CK_Pedidos_Entrega", "num_nonnulls(\"Direccion\", \"Tienda\") = 1"));

        pedido.Property(p => p.Id).ValueGeneratedNever();
        pedido.Property(p => p.Numero).UseIdentityAlwaysColumn();
        pedido.Property(p => p.Recibe).HasMaxLength(DatosDeEntrega.RecibeMaximo);
        pedido.Property(p => p.Telefono).HasMaxLength(8);
        pedido.Property(p => p.Direccion).HasMaxLength(DatosDeEntrega.DireccionMaxima);
        pedido.Property(p => p.Tienda).HasMaxLength(50);
        pedido.Property(p => p.CostoDeEnvio).HasPrecision(12, 2);
        pedido.Property(p => p.Total).HasPrecision(12, 2);
        pedido.Property(p => p.UltimosCuatro).HasMaxLength(4);
        pedido.HasOne<Cliente>().WithMany().HasForeignKey(p => p.ClienteId).OnDelete(DeleteBehavior.Restrict);
        // Segunda barrera contra el doble cobro.
        pedido.HasIndex(p => new { p.ClienteId, p.Intento }).IsUnique();

        pedido.OwnsMany(p => p.Lineas, linea =>
        {
            linea.ToTable("LineasDePedido");
            linea.WithOwner().HasForeignKey("PedidoId");
            linea.HasKey("PedidoId", nameof(LineaDePedido.ProductoId));
            linea.Property(l => l.ProductoId).ValueGeneratedNever();
            linea.Property(l => l.Nombre).HasMaxLength(DatosDeProducto.NombreMaximo);
            linea.Property(l => l.Precio).HasPrecision(8, 2);
            linea.HasOne<Producto>().WithMany().HasForeignKey(l => l.ProductoId).OnDelete(DeleteBehavior.Restrict);
        });
    }
}
