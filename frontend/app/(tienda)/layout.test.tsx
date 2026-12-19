import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";
import TiendaLayout from "./layout";

beforeEach(() => {
  render(
    <TiendaLayout>
      <main>Productos</main>
    </TiendaLayout>,
  );
});

afterEach(cleanup);

const leerEnlaces = (zona: HTMLElement) =>
  within(zona)
    .getAllByRole("link")
    .map((enlace) => enlace.getAttribute("href"));

test("el logo y Productos se quedan en esta tienda; las demás secciones llevan a cemaco.com", () => {
  const [productos, ...enlaces] = leerEnlaces(screen.getByRole("navigation"));

  expect(screen.getByRole("link", { name: "CEMACO" }).getAttribute("href")).toBe("/");
  expect(productos).toBe("/productos");
  expect(enlaces).toContain("https://www.cemaco.com/tiendas");
  expect(enlaces.every((enlace) => enlace?.startsWith("https://www.cemaco.com/"))).toBe(true);
});

// Activarlos sin que hagan nada engañaría a quien los use.
test("lo que todavía no existe se ve, pero no se puede usar", () => {
  expect(screen.getByRole("searchbox", { name: "Buscar productos" })).toHaveProperty(
    "disabled",
    true,
  );
  for (const boton of screen.getAllByRole("button")) {
    expect(boton).toHaveProperty("disabled", true);
    expect(boton.title).toBe("Disponible próximamente");
  }
});

test("el footer aclara que no es el sitio oficial y no pide datos", () => {
  const pie = screen.getByRole("contentinfo");

  expect(pie.textContent).toContain("Este no es el sitio oficial de Cemaco");
  expect(within(pie).queryByRole("textbox")).toBeNull();
  expect(leerEnlaces(pie)).toEqual(
    expect.arrayContaining([
      "https://www.cemaco.com/garantia-total",
      "https://empresas.cemaco.com/",
      "mailto:tusamigos@cemaco.com",
      "tel:+50224999990",
    ]),
  );
});

test("con el teclado se puede saltar el menú", () => {
  const [saltar] = screen.getAllByRole("link");
  const destino = saltar?.getAttribute("href")?.slice(1) ?? "";

  expect(saltar?.textContent).toBe("Saltar al contenido");
  expect(document.getElementById(destino)?.textContent).toBe("Productos");
});
