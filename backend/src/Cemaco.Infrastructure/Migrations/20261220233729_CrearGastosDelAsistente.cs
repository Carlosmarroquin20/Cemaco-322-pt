using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Cemaco.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class CrearGastosDelAsistente : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "GastosDelAsistente",
                columns: table => new
                {
                    Dia = table.Column<DateOnly>(type: "date", nullable: false),
                    Dolares = table.Column<decimal>(type: "numeric(12,6)", precision: 12, scale: 6, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_GastosDelAsistente", x => x.Dia);
                });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "GastosDelAsistente");
        }
    }
}
