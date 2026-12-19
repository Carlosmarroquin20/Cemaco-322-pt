import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import Page from "./page";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

async function abrirCon(cantidad: number) {
  const elementos = Array.from({ length: cantidad }, (_, i) => ({
    id: String(i),
    nombre: `Olla ${i}`,
    precio: 90,
    imagen: "a",
  }));
  vi.stubGlobal("fetch", async () =>
    Response.json({ elementos, numero: 1, total: cantidad, paginas: 1 }),
  );
  render(await Page());
}

const leerAcceso = () =>
  screen.getByRole("link", { name: "Ver los productos de cocina" }).getAttribute("href");

test("lleva a la página de productos y enseña solo una muestra", async () => {
  await abrirCon(20);

  expect(leerAcceso()).toBe("/productos");
  expect(screen.getAllByRole("listitem")).toHaveLength(5);
});

test("sin productos no deja una sección vacía", async () => {
  await abrirCon(0);

  expect(leerAcceso()).toBe("/productos");
  expect(screen.queryByRole("heading", { name: /nuestros productos/ })).toBeNull();
});
