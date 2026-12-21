import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { CarruselPortada } from "./carrusel-portada";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

test("muestra 4 banners con controles manuales y enlaces correctos", () => {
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

test("avanza solo cada 4 segundos y permite pausar o detener al pasar el puntero", () => {
  vi.useFakeTimers();
  render(<CarruselPortada />);

  act(() => vi.advanceTimersByTime(4000));
  expect(
    screen.getByRole("button", { name: "Diapositiva 2 de 4" }).getAttribute("aria-current"),
  ).toBe("true");

  // Pausar detiene el avance automático.
  fireEvent.click(screen.getByRole("button", { name: "Pausar carrusel" }));
  act(() => vi.advanceTimersByTime(8000));
  expect(
    screen.getByRole("button", { name: "Diapositiva 2 de 4" }).getAttribute("aria-current"),
  ).toBe("true");

  // Al reanudar vuelve a avanzar cada 4 s (y se detiene al pasar el puntero).
  fireEvent.click(screen.getByRole("button", { name: "Reanudar carrusel" }));
  const seccion = screen.getByRole("region", { name: "Banners principales de inicio" });
  fireEvent.mouseEnter(seccion);
  act(() => vi.advanceTimersByTime(4000));
  expect(
    screen.getByRole("button", { name: "Diapositiva 2 de 4" }).getAttribute("aria-current"),
  ).toBe("true");

  fireEvent.mouseLeave(seccion);
  act(() => vi.advanceTimersByTime(4000));
  expect(
    screen.getByRole("button", { name: "Diapositiva 3 de 4" }).getAttribute("aria-current"),
  ).toBe("true");
});

// En celular la imagen con texto alternativo está oculta: sin este texto, el enlace no tendría nombre.
test("los lectores de pantalla leen el texto de la versión de celular", () => {
  render(<CarruselPortada />);

  expect(screen.getByText("Ver productos").closest("[aria-hidden]")).toBeNull();
});
