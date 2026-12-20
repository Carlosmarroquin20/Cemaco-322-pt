import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import type { Producto } from "./producto";
import { categorias, publicado } from "./producto-de-prueba";
import { TablaDeProductos } from "./tabla-de-productos";

vi.mock("next/navigation", () => ({ useRouter: () => ({}) }));

afterEach(cleanup);

function mostrar(cambios: Partial<Producto> = {}, puedeEliminar = true) {
  render(
    <TablaDeProductos
      productos={[{ ...publicado, ...cambios }]}
      categorias={categorias}
      puedeEliminar={puedeEliminar}
    />,
  );
  return screen.getAllByRole("row")[1]?.textContent;
}

test("muestra los datos, el precio en quetzales y la imagen principal", () => {
  const fila = mostrar();

  expect(fila).toContain("SAR-26 · Ollas y sartenes");
  expect(fila).toMatch(/Q\s?1,159\.90/);
  expect(fila).toContain("Publicado");
  expect(fila).not.toContain("Stock bajo");
  expect(document.querySelector("img")?.getAttribute("src")).toBe(
    "/api/panel/productos/7/imagenes/a?miniatura=true",
  );
});

test.each(["Sartén", "Editar Sartén"])("«%s» lleva a editar el producto", (name) => {
  mostrar();

  expect(screen.getByRole("link", { name }).getAttribute("href")).toBe("/panel/productos/7");
});

test("avisa del stock bajo", () => {
  const fila = mostrar({ inventario: 5, inventarioBajo: true, visibleEnTienda: false });

  expect(screen.getByText("Stock bajo")).toBeDefined();
  expect(fila).toContain("No publicado: stock bajo");
});

test("dice todo lo que falta para publicar", () => {
  const fila = mostrar({ inventarioBajo: true, imagenes: [], visibleEnTienda: false });

  expect(fila).toContain("No publicado: stock bajo y sin imagen");
});

test("solo ofrece eliminar a quien puede hacerlo, pero todos pueden editar", () => {
  mostrar({}, false);

  expect(screen.getByRole("link", { name: "Editar Sartén" })).toBeDefined();
  expect(screen.queryByRole("button", { name: "Eliminar Sartén" })).toBeNull();
});
