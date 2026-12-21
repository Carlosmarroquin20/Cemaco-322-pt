import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { agregarAlCarrito, leerCarrito } from "./carrito";
import { abrirPanelDelCarrito, PanelDelCarrito } from "./panel-del-carrito";

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.unstubAllGlobals();
});

const olla = { productoId: "olla", nombre: "Olla de presión", precio: 250, imagen: "a" };

function responder(precios: Record<string, typeof olla>) {
  const fetch = vi.fn(async (_ruta: string, opciones?: RequestInit) => {
    const { lineas } = JSON.parse(String(opciones?.body));
    const revisadas = lineas
      .filter(({ productoId }: { productoId: string }) => precios[productoId])
      .map(({ productoId, cantidad }: { productoId: string; cantidad: number }) => {
        const producto = precios[productoId];
        return { ...producto, cantidad, subtotal: (producto?.precio ?? 0) * cantidad };
      });
    return Response.json({
      lineas: revisadas,
      noDisponibles: [],
      total: revisadas.reduce(
        (suma: number, { subtotal }: { subtotal: number }) => suma + subtotal,
        0,
      ),
    });
  });
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

const esperar = () => act(() => new Promise((seguir) => setTimeout(seguir, 0)));

test("se abre al agregar un producto, consulta precios a la API y permite quitar o ir al carrito", async () => {
  responder({ olla });
  render(<PanelDelCarrito />);

  expect(screen.queryByRole("dialog")).toBeNull();

  act(() => {
    agregarAlCarrito("olla", 2);
    abrirPanelDelCarrito();
  });
  await esperar();

  const panel = screen.getByRole("dialog", { name: "Mi Carreta" });
  expect(within(panel).getByRole("link", { name: "Olla de presión" }).getAttribute("href")).toBe(
    "/productos/olla",
  );
  expect(within(panel).getAllByText(/Q\s?500\.00/)).toHaveLength(3);
  expect(
    within(panel).getByRole("link", { name: "Ver carreta y pagar" }).getAttribute("href"),
  ).toBe("/carrito");

  fireEvent.click(within(panel).getByRole("button", { name: "Quitar Olla de presión" }));
  await esperar();

  expect(leerCarrito()).toEqual([]);
  expect(within(panel).getByText("Tu carrito está vacío.")).toBeDefined();
});

test("se cierra con el botón cerrar o con Escape", async () => {
  responder({ olla });
  render(<PanelDelCarrito />);

  act(() => {
    agregarAlCarrito("olla", 1);
    abrirPanelDelCarrito();
  });
  await esperar();
  expect(screen.getByRole("dialog", { name: "Mi Carreta" })).toBeDefined();
  expect(document.documentElement.classList.contains("sin-scroll")).toBe(true);

  fireEvent.keyDown(window, { key: "Escape" });
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(document.documentElement.classList.contains("sin-scroll")).toBe(false);

  act(() => abrirPanelDelCarrito());
  await esperar();
  fireEvent.click(screen.getByRole("button", { name: "Cerrar Mi Carreta" }));
  expect(screen.queryByRole("dialog")).toBeNull();
});
