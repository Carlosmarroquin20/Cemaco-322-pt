using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace Cemaco.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class CrearReclamos : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "Reclamos",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    Numero = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityAlwaysColumn),
                    PedidoId = table.Column<Guid>(type: "uuid", nullable: false),
                    Motivo = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                    Descripcion = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: false),
                    CreadoEn = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    Estado = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                    Respuesta = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: true),
                    Responsable = table.Column<string>(type: "character varying(256)", maxLength: 256, nullable: true),
                    AtendidoEn = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                    xmin = table.Column<uint>(type: "xid", rowVersion: true, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Reclamos", x => x.Id);
                    table.CheckConstraint("CK_Reclamos_Respuesta", "(\"Estado\" = 'Cerrado') = (\"Respuesta\" IS NOT NULL)");
                    table.ForeignKey(
                        name: "FK_Reclamos_Pedidos_PedidoId",
                        column: x => x.PedidoId,
                        principalTable: "Pedidos",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_Reclamos_Numero",
                table: "Reclamos",
                column: "Numero",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_Reclamos_PedidoId",
                table: "Reclamos",
                column: "PedidoId");

            migrationBuilder.CreateIndex(
                name: "IX_Reclamos_PedidoId_SinCerrar",
                table: "Reclamos",
                column: "PedidoId",
                unique: true,
                filter: "\"Estado\" <> 'Cerrado'");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "Reclamos");
        }
    }
}
