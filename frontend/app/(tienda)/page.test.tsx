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

test("los accesos llevan a las páginas de servicio o a direcciones verificadas de cemaco.com", async () => {
  await abrirCon(0);

  const enlaces = screen
    .getAllByRole("link")
    .map((enlace) => enlace.getAttribute("href"))
    .filter((href): href is string => Boolean(href) && href !== "/productos");

  const deServicio = enlaces.filter((href) => href.startsWith("/servicios/"));
  expect(deServicio).toHaveLength(4);
  const externos = enlaces.filter((href) => !deServicio.includes(href));
  expect(externos.length).toBeGreaterThan(0);
  expect(externos.every((href) => href.startsWith("https://www.cemaco.com/"))).toBe(true);
});

test("los lectores de pantalla leen el texto del banner de la app en celular", async () => {
  await abrirCon(0);

  expect(screen.getByText("Descarga nuestra app").closest("[aria-hidden]")).toBeNull();
});
