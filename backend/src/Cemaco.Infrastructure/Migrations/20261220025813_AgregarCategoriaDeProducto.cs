using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Cemaco.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AgregarCategoriaDeProducto : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // Los productos que ya existen quedan aquí hasta que alguien los edite. Un texto vacío no es una categoría.
            migrationBuilder.AddColumn<string>(
                name: "Categoria",
                table: "Productos",
                type: "character varying(20)",
                maxLength: 20,
                nullable: false,
                defaultValue: "Utensilios");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "Categoria",
                table: "Productos");
        }
    }
}
