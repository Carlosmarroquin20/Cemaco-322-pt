using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Cemaco.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AgregarCategorias : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AlterDatabase()
                .Annotation("Npgsql:CollationDefinition:sin_mayusculas_ni_tildes", "es-u-ks-level1,es-u-ks-level1,icu,False")
                .Annotation("Npgsql:PostgresExtension:unaccent", ",,")
                .OldAnnotation("Npgsql:PostgresExtension:unaccent", ",,");

            migrationBuilder.CreateTable(
                name: "Categorias",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    Nombre = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false, collation: "sin_mayusculas_ni_tildes")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Categorias", x => x.Id);
                });

            // Las cuatro que antes estaban fijas en el código. Cada producto conserva la suya.
            migrationBuilder.AddColumn<Guid>(
                name: "CategoriaId",
                table: "Productos",
                type: "uuid",
                nullable: true);

            migrationBuilder.Sql("""
                INSERT INTO "Categorias" ("Id", "Nombre") VALUES
                    ('01a29000-0000-7000-8000-000000000001', 'Ollas y sartenes'),
                    ('01a29000-0000-7000-8000-000000000002', 'Electrodomésticos'),
                    ('01a29000-0000-7000-8000-000000000003', 'Mesa y vajilla'),
                    ('01a29000-0000-7000-8000-000000000004', 'Utensilios');

                UPDATE "Productos" SET "CategoriaId" = CASE "Categoria"
                    WHEN 'OllasYSartenes' THEN '01a29000-0000-7000-8000-000000000001'::uuid
                    WHEN 'Electrodomesticos' THEN '01a29000-0000-7000-8000-000000000002'::uuid
                    WHEN 'MesaYVajilla' THEN '01a29000-0000-7000-8000-000000000003'::uuid
                    WHEN 'Utensilios' THEN '01a29000-0000-7000-8000-000000000004'::uuid
                END;
                """);

            migrationBuilder.AlterColumn<Guid>(
                name: "CategoriaId",
                table: "Productos",
                type: "uuid",
                nullable: false,
                oldClrType: typeof(Guid),
                oldType: "uuid",
                oldNullable: true);

            migrationBuilder.DropColumn(
                name: "Categoria",
                table: "Productos");

            migrationBuilder.CreateIndex(
                name: "IX_Productos_CategoriaId",
                table: "Productos",
                column: "CategoriaId");

            migrationBuilder.CreateIndex(
                name: "IX_Categorias_Nombre",
                table: "Categorias",
                column: "Nombre",
                unique: true);

            migrationBuilder.AddForeignKey(
                name: "FK_Productos_Categorias_CategoriaId",
                table: "Productos",
                column: "CategoriaId",
                principalTable: "Categorias",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Productos_Categorias_CategoriaId",
                table: "Productos");

            migrationBuilder.DropTable(
                name: "Categorias");

            migrationBuilder.DropIndex(
                name: "IX_Productos_CategoriaId",
                table: "Productos");

            migrationBuilder.DropColumn(
                name: "CategoriaId",
                table: "Productos");

            migrationBuilder.AlterDatabase()
                .Annotation("Npgsql:PostgresExtension:unaccent", ",,")
                .OldAnnotation("Npgsql:CollationDefinition:sin_mayusculas_ni_tildes", "es-u-ks-level1,es-u-ks-level1,icu,False")
                .OldAnnotation("Npgsql:PostgresExtension:unaccent", ",,");

            // Las categorías nuevas no existían antes, así que todos los productos quedan en una válida.
            migrationBuilder.AddColumn<string>(
                name: "Categoria",
                table: "Productos",
                type: "character varying(20)",
                maxLength: 20,
                nullable: false,
                defaultValue: "Utensilios");
        }
    }
}
