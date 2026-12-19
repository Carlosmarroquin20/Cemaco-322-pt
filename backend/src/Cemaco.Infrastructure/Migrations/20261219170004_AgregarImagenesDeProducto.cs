using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Cemaco.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AgregarImagenesDeProducto : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<Guid[]>(
                name: "Imagenes",
                table: "Productos",
                type: "uuid[]",
                nullable: false,
                defaultValue: new Guid[0]);

            migrationBuilder.AddCheckConstraint(
                name: "CK_Productos_Imagenes",
                table: "Productos",
                sql: "cardinality(\"Imagenes\") <= 6");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropCheckConstraint(
                name: "CK_Productos_Imagenes",
                table: "Productos");

            migrationBuilder.DropColumn(
                name: "Imagenes",
                table: "Productos");
        }
    }
}
