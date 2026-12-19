using Microsoft.EntityFrameworkCore;

namespace Cemaco.Infrastructure;

public sealed class CemacoDbContext(DbContextOptions<CemacoDbContext> options) : DbContext(options);
