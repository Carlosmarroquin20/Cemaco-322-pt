using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace Cemaco.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class CrearHistorial : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "CambiosDelPanel",
                columns: table => new
                {
                    Id = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityAlwaysColumn),
                    Responsable = table.Column<string>(type: "character varying(256)", maxLength: 256, nullable: false),
                    Accion = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                    Elemento = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                    ElementoId = table.Column<Guid>(type: "uuid", nullable: false),
                    Nombre = table.Column<string>(type: "character varying(150)", maxLength: 150, nullable: false),
                    Detalles = table.Column<string[]>(type: "text[]", nullable: false),
                    Fecha = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false, defaultValueSql: "now()")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_CambiosDelPanel", x => x.Id);
                });

            migrationBuilder.CreateIndex(
                name: "IX_CambiosDelPanel_ElementoId",
                table: "CambiosDelPanel",
                column: "ElementoId");

            // La API solo agrega y lee: ni con su usuario se puede cambiar o borrar lo que ya quedó registrado.
            migrationBuilder.Sql("""REVOKE UPDATE, DELETE ON "CambiosDelPanel" FROM cemaco_api;""");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "CambiosDelPanel");
        }
    }
}
