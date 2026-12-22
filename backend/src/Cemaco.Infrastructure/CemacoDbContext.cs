using Cemaco.Domain;
using Cemaco.Infrastructure.Asistente;
using Cemaco.Infrastructure.Categorias;
using Cemaco.Infrastructure.Clientes;
using Cemaco.Infrastructure.Historial;
using Cemaco.Infrastructure.Pedidos;
using Cemaco.Infrastructure.Productos;
using Cemaco.Infrastructure.Reclamos;
using Cemaco.Infrastructure.Tarjetas;
using Cemaco.Infrastructure.Usuarios;
using Microsoft.AspNetCore.DataProtection.EntityFrameworkCore;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;

namespace Cemaco.Infrastructure;

public sealed class CemacoDbContext(DbContextOptions<CemacoDbContext> options)
    : IdentityUserContext<Usuario, Guid>(options), IDataProtectionKeyContext
{
    public DbSet<Producto> Productos => Set<Producto>();

    public DbSet<Categoria> Categorias => Set<Categoria>();

    public DbSet<DataProtectionKey> DataProtectionKeys => Set<DataProtectionKey>();

    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder);

        // Quita las tildes al buscar: "sarten" encuentra "Sartén".
        builder.HasPostgresExtension("unaccent");
        builder.HasSequence("NumerosDeSku");
        builder.HasCollation(
            CategoriaConfiguration.SinMayusculasNiTildes, locale: "es-u-ks-level1", provider: "icu", deterministic: false);

        builder.Entity<Usuario>(usuario =>
        {
            usuario.ToTable("Usuarios");
            // Como texto: un número cambiaría de significado si se reordena el enum.
            usuario.Property(u => u.Rol).HasConversion<string>().HasMaxLength(20);
        });

        builder.Entity<GastoDelAsistente>(gasto =>
        {
            gasto.ToTable("GastosDelAsistente");
            gasto.HasKey(g => g.Dia);
            gasto.Property(g => g.Dolares).HasPrecision(12, 6);
        });

        builder.ApplyConfiguration(new CategoriaConfiguration());
        builder.ApplyConfiguration(new ClienteConfiguration());
        builder.ApplyConfiguration(new TarjetaConfiguration());
        builder.ApplyConfiguration(new ProductoConfiguration());
        builder.ApplyConfiguration(new PedidoConfiguration());
        builder.ApplyConfiguration(new ReclamoConfiguration());
        builder.ApplyConfiguration(new CambioDelPanelConfiguration());
    }
}
