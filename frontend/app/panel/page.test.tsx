import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import Page from "./page";
import { publicado } from "./producto-de-prueba";

const consultar = vi.hoisted(() => vi.fn());
vi.mock("./consultar", () => ({ consultar }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({}),
  redirect: (ruta: string) => {
    throw new Error(`redirige a ${ruta}`);
  },
}));

function responder(productos: object) {
  consultar.mockImplementation(async (ruta: string) =>
    ruta === "/sesion" ? { correo: "admin@prueba.test", rol: "Administrador" } : productos,
  );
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
  responder({ elementos: [], numero: 1, total: 0, paginas: 0 });

  render(await abrir({ buscar: "olla" }));
  expect(screen.getByText("Ningún producto coincide con «olla».")).toBeDefined();
  cleanup();

  render(await abrir());
  expect(screen.getByText("Todavía no hay productos.")).toBeDefined();
  expect(screen.queryByRole("link", { name: "Ver todos" })).toBeNull();
});
