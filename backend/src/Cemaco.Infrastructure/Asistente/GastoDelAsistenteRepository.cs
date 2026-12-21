using Cemaco.Application.Asistente;
using Microsoft.EntityFrameworkCore;

namespace Cemaco.Infrastructure.Asistente;

internal sealed class GastoDelAsistenteRepository(CemacoDbContext db) : IGastoDelAsistenteRepository
{
    public Task<decimal> TotalDelDiaAsync(DateOnly dia, CancellationToken cancelacion) =>
        db.Set<GastoDelAsistente>()
            .Where(gasto => gasto.Dia == dia)
            .Select(gasto => gasto.Dolares)
            .SingleOrDefaultAsync(cancelacion);

    public Task SumarAsync(DateOnly dia, decimal dolares, CancellationToken cancelacion) =>
        db.Database.ExecuteSqlAsync(
            $"""
            INSERT INTO "GastosDelAsistente" ("Dia", "Dolares") VALUES ({dia}, {dolares})
            ON CONFLICT ("Dia") DO UPDATE SET "Dolares" = "GastosDelAsistente"."Dolares" + EXCLUDED."Dolares"
            """,
            cancelacion);
}
