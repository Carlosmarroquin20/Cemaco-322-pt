using Cemaco.Infrastructure.Usuarios;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;

namespace Cemaco.Infrastructure;

public sealed class CemacoDbContext(DbContextOptions<CemacoDbContext> options)
    : IdentityUserContext<Usuario, Guid>(options)
{
    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder);

        builder.Entity<Usuario>(usuario =>
        {
            usuario.ToTable("Usuarios");
            // Como texto: un número cambiaría de significado si se reordena el enum.
            usuario.Property(u => u.Rol).HasConversion<string>().HasMaxLength(20);
        });
    }
}
