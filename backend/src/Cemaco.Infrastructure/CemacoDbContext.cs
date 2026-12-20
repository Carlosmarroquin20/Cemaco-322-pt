using Cemaco.Domain;
using Cemaco.Infrastructure.Productos;
using Cemaco.Infrastructure.Usuarios;
using Microsoft.AspNetCore.DataProtection.EntityFrameworkCore;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;

namespace Cemaco.Infrastructure;

public sealed class CemacoDbContext(DbContextOptions<CemacoDbContext> options)
    : IdentityUserContext<Usuario, Guid>(options), IDataProtectionKeyContext
{
    public DbSet<Producto> Productos => Set<Producto>();

    public DbSet<DataProtectionKey> DataProtectionKeys => Set<DataProtectionKey>();

    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder);

        // Quita las tildes al buscar: "sarten" encuentra "Sartén".
        builder.HasPostgresExtension("unaccent");
        builder.HasSequence("NumerosDeSku");

        builder.Entity<Usuario>(usuario =>
        {
            usuario.ToTable("Usuarios");
            // Como texto: un número cambiaría de significado si se reordena el enum.
            usuario.Property(u => u.Rol).HasConversion<string>().HasMaxLength(20);
        });

        builder.ApplyConfiguration(new ProductoConfiguration());
    }
}
