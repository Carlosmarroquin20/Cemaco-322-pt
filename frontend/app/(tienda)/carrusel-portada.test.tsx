import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { CarruselPortada } from "./carrusel-portada";

afterEach(cleanup);

test("muestra 4 banners con cambio solo manual y enlaces correctos", () => {
  render(<CarruselPortada />);

  expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Todo para tu cocina y mesa");
  expect(
    screen.getByRole("link", { name: /Todo para tu cocina y mesa/ }).getAttribute("href"),
  ).toBe("/productos");
  expect(
    screen.getByRole("button", { name: "Diapositiva 1 de 4" }).getAttribute("aria-current"),
  ).toBe("true");

  fireEvent.click(screen.getByRole("button", { name: "Siguiente diapositiva" }));
  expect(screen.getByRole("link", { name: /para tu Navidad/ }).getAttribute("href")).toBe(
    "https://www.cemaco.com/guiasderegalo",
  );

  fireEvent.click(screen.getByRole("button", { name: "Diapositiva 3 de 4" }));
  expect(screen.getByRole("link", { name: /garantía del fabricante/i }).getAttribute("href")).toBe(
    "https://www.cemaco.com/garantia-total",
  );

  fireEvent.click(screen.getByRole("button", { name: "Diapositiva 4 de 4" }));
  expect(screen.getByRole("link", { name: /Para tus convivios/ }).getAttribute("href")).toBe(
    "https://www.cemaco.com/novedades",
  );

  fireEvent.click(screen.getByRole("button", { name: "Diapositiva anterior" }));
  expect(
    screen.getByRole("button", { name: "Diapositiva 3 de 4" }).getAttribute("aria-current"),
  ).toBe("true");
});

// En celular la imagen con texto alternativo está oculta: sin este texto, el enlace no tendría nombre.
test("los lectores de pantalla leen el texto de la versión de celular", () => {
  render(<CarruselPortada />);

  expect(screen.getByText("Ver productos").closest("[aria-hidden]")).toBeNull();
});
