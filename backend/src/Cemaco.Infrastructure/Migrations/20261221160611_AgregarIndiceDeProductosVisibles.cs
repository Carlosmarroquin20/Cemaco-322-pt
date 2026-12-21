using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Cemaco.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AgregarIndiceDeProductosVisibles : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateIndex(
                name: "IX_Productos_Visibles",
                table: "Productos",
                columns: new[] { "CategoriaId", "Precio", "Id" },
                filter: "NOT \"Eliminado\" AND \"Inventario\" > 5 AND cardinality(\"Imagenes\") > 0");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_Productos_Visibles",
                table: "Productos");
        }
    }
}
