using Cemaco.Application.Tarjetas;
using Cemaco.Domain;
using Microsoft.EntityFrameworkCore;

namespace Cemaco.Infrastructure.Tarjetas;

internal sealed class TarjetaRepository(CemacoDbContext db) : ITarjetaRepository
{
    public Task<Tarjeta> BuscarPorClienteAsync(Guid clienteId, CancellationToken cancelacion) =>
        db.Set<Tarjeta>().AsNoTracking().SingleAsync(tarjeta => tarjeta.ClienteId == clienteId, cancelacion);

    public Task<Tarjeta> BloquearPorClienteAsync(Guid clienteId, CancellationToken cancelacion) =>
        db.Set<Tarjeta>()
            .FromSql($"""SELECT * FROM "Tarjetas" WHERE "ClienteId" = {clienteId} FOR UPDATE""")
            .SingleAsync(cancelacion);
}
