using Cemaco.Domain;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Cemaco.Infrastructure.Clientes;

/// <summary>Lo mismo que Identity configura por su cuenta para la tabla de usuarios del panel.</summary>
internal sealed class ClienteConfiguration : IEntityTypeConfiguration<Cliente>
{
    public const string IndiceDeCorreo = "IX_Clientes_NormalizedUserName";

    public void Configure(EntityTypeBuilder<Cliente> cliente)
    {
        cliente.ToTable("Clientes");
        cliente.Property(c => c.Id).ValueGeneratedNever();
        cliente.Property(c => c.UserName).HasMaxLength(256);
        cliente.Property(c => c.NormalizedUserName).HasMaxLength(256);
        cliente.Property(c => c.Email).HasMaxLength(256);
        cliente.Property(c => c.NormalizedEmail).HasMaxLength(256);
        cliente.Property(c => c.ConcurrencyStamp).IsConcurrencyToken();
        cliente.HasIndex(c => c.NormalizedUserName).HasDatabaseName(IndiceDeCorreo).IsUnique();
        cliente.HasOne(c => c.Tarjeta).WithOne().HasForeignKey<Tarjeta>(tarjeta => tarjeta.ClienteId);
    }
}
