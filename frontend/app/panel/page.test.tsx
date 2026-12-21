import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import Page from "./page";
import type { ResumenDeProductos } from "./producto";
import { categorias, publicado } from "./producto-de-prueba";

const consultar = vi.hoisted(() => vi.fn());
vi.mock("./consultar", () => ({ consultar }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({}),
  redirect: (ruta: string) => {
    throw new Error(`redirige a ${ruta}`);
  },
}));

const resumenPorDefecto: ResumenDeProductos = {
  total: 20,
  publicados: 12,
  stockBajo: 5,
  sinImagen: 3,
};

function responder(productos: object, resumen: ResumenDeProductos = resumenPorDefecto) {
  consultar.mockImplementation(async (ruta: string) => {
    if (ruta === "/sesion") return { correo: "admin@prueba.test", rol: "Administrador" };
    if (ruta === "/productos/resumen") return resumen;
    if (ruta === "/categorias") return categorias;
    return productos;
  });
}

const abrir = (consulta: Record<string, string> = {}) =>
  Page({ params: Promise.resolve({}), searchParams: Promise.resolve(consulta) });

beforeEach(() => consultar.mockReset());
afterEach(cleanup);

test("si la última página se quedó sin productos lleva a la anterior, con la misma búsqueda", async () => {
  responder({ elementos: [], numero: 3, total: 40, paginas: 2 });

  await expect(abrir({ pagina: "3" })).rejects.toThrow("redirige a /panel?pagina=2");
  await expect(abrir({ pagina: "3", buscar: "olla" })).rejects.toThrow(
    "redirige a /panel?buscar=olla&pagina=2",
  );
});

test("busca lo escrito, lo conserva en el campo y no lo pierde al cambiar de página", async () => {
  responder({ elementos: [publicado], numero: 1, total: 30, paginas: 2 });

  render(await abrir({ buscar: " olla & más " }));

  expect(consultar).toHaveBeenCalledWith("/productos?buscar=olla+%26+m%C3%A1s&pagina=1");
  expect(screen.getByRole("searchbox", { name: "Buscar por nombre o SKU" })).toHaveProperty(
    "value",
    "olla & más",
  );
  expect(screen.getByRole("link", { name: "Siguiente" }).getAttribute("href")).toBe(
    "?buscar=olla+%26+m%C3%A1s&pagina=2",
  );
  expect(screen.getByRole("link", { name: "Ver todos" }).getAttribute("href")).toBe("/panel");
});

test("distingue no encontrar nada de no tener productos", async () => {
  responder(
    { elementos: [], numero: 1, total: 0, paginas: 0 },
    {
      total: 0,
      publicados: 0,
      stockBajo: 0,
      sinImagen: 0,
    },
  );

  render(await abrir({ buscar: "olla" }));
  expect(screen.getByText("Ningún producto coincide con «olla».")).toBeDefined();
  cleanup();

  render(await abrir());
  expect(screen.getByText("Todavía no hay productos.")).toBeDefined();
  expect(screen.queryByRole("link", { name: "Ver todos" })).toBeNull();
});

test("muestra las cifras de resumen y conserva el filtro junto con la búsqueda y paginación", async () => {
  responder(
    { elementos: [publicado], numero: 1, total: 25, paginas: 2 },
    { total: 20, publicados: 12, stockBajo: 5, sinImagen: 3 },
  );

  render(await abrir({ buscar: "sarten", filtro: "stockBajo" }));

  expect(consultar).toHaveBeenCalledWith("/productos/resumen");
  expect(consultar).toHaveBeenCalledWith("/productos?buscar=sarten&filtro=stockBajo&pagina=1");
  expect(screen.getByRole("region", { name: "Resumen del catálogo" }).textContent).toContain("12");
  expect(screen.getByRole("link", { name: "Stock bajo" }).getAttribute("aria-current")).toBe(
    "page",
  );
  expect(screen.getByRole("link", { name: "Publicados" }).getAttribute("href")).toBe(
    "/panel?buscar=sarten&filtro=publicados",
  );
  expect(screen.getByRole("link", { name: "Siguiente" }).getAttribute("href")).toBe(
    "?buscar=sarten&filtro=stockBajo&pagina=2",
  );
  const verTienda = screen.getByRole("link", { name: "Ver tienda" });
  expect(verTienda.getAttribute("href")).toBe("/productos");
  expect(verTienda.getAttribute("target")).toBe("_blank");
  expect(verTienda.getAttribute("rel")).toBe("noopener noreferrer");
});

test("muestra el rango exacto de la página actual", async () => {
  responder({ elementos: [publicado], numero: 2, total: 21, paginas: 2 });

  render(await abrir({ pagina: "2" }));

  expect(screen.getByText("Mostrando 21–21 de 21 productos")).toBeDefined();
});
