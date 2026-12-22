using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Cemaco.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AgregarEstadosDePedido : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "Estado",
                table: "Pedidos",
                type: "character varying(20)",
                maxLength: 20,
                nullable: false,
                defaultValue: "Recibido");

            migrationBuilder.CreateTable(
                name: "CambiosDePedido",
                columns: table => new
                {
                    Estado = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                    PedidoId = table.Column<Guid>(type: "uuid", nullable: false),
                    Fecha = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    Responsable = table.Column<string>(type: "character varying(256)", maxLength: 256, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_CambiosDePedido", x => new { x.PedidoId, x.Estado });
                    table.ForeignKey(
                        name: "FK_CambiosDePedido_Pedidos_PedidoId",
                        column: x => x.PedidoId,
                        principalTable: "Pedidos",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            // Los pedidos anteriores empiezan en Recibido, con la fecha en que se pagaron.
            migrationBuilder.Sql("""
                INSERT INTO "CambiosDePedido" ("PedidoId", "Estado", "Fecha")
                SELECT "Id", 'Recibido', "CreadoEn" FROM "Pedidos";
                """);

            migrationBuilder.CreateIndex(
                name: "IX_Pedidos_Numero",
                table: "Pedidos",
                column: "Numero",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "CambiosDePedido");

            migrationBuilder.DropIndex(
                name: "IX_Pedidos_Numero",
                table: "Pedidos");

            migrationBuilder.DropColumn(
                name: "Estado",
                table: "Pedidos");
        }
    }
}
