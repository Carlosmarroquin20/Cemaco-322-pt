using Cemaco.Domain;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using static Cemaco.Domain.EstadoDePedido;

namespace Cemaco.Tests;

[Collection<ColeccionConBase>]
public class SeguimientoTests(ApiConBase api)
{
    [Fact]
    public void Al_migrar_los_pedidos_anteriores_quedan_recibidos_en_la_fecha_en_que_se_pagaron()
    {
        api.UsarComoMigraciones("pedidos", ApiConBase.Cuentas, db =>
        {
            db.GetService<IMigrator>().Migrate("AgregarIndiceDeProductosVisibles");
            db.Database.ExecuteSql($"""
                WITH cliente AS (
                    INSERT INTO "Clientes" ("Id", "EmailConfirmed", "PhoneNumberConfirmed", "TwoFactorEnabled", "LockoutEnabled", "AccessFailedCount")
                    VALUES (uuidv7(), false, false, false, true, 0) RETURNING "Id")
                INSERT INTO "Pedidos"
                    ("Id", "ClienteId", "Intento", "CreadoEn", "Recibe", "Telefono", "Tienda", "CostoDeEnvio", "Total", "UltimosCuatro")
                SELECT uuidv7(), "Id", uuidv7(), '2026-12-01T10:00:00Z', 'Ana', '55551234', 'Zona 4', 0, 10, '0007' FROM cliente
                """);

            db.Database.Migrate();

            var pedido = db.Set<Pedido>().Single();
            Assert.Equal(Recibido, pedido.Estado);
            Assert.Equal(new(Recibido, pedido.CreadoEn, null), Assert.Single(pedido.Cambios));
        });
    }
}
