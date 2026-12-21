import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { agregarAlCarrito, leerCarrito } from "../carrito";
import { ContenidoDelCarrito } from "./contenido-del-carrito";

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.unstubAllGlobals();
});

const olla = { productoId: "olla", nombre: "Olla", precio: 100, imagen: "a" };

/** Responde como la API: con el precio que tenga ella, no el que se guardó. */
function responder(precios: Record<string, typeof olla>) {
  const fetch = vi.fn(async (_ruta: string, opciones?: RequestInit) => {
    const { lineas } = JSON.parse(String(opciones?.body));
    const enVenta = lineas.filter(({ productoId }: { productoId: string }) => precios[productoId]);
    const revisadas = enVenta.map(
      ({ productoId, cantidad }: { productoId: string; cantidad: number }) => {
        const producto = precios[productoId];
        return { ...producto, cantidad, subtotal: (producto?.precio ?? 0) * cantidad };
      },
    );
    return Response.json({
      lineas: revisadas,
      noDisponibles: lineas
        .filter(({ productoId }: { productoId: string }) => !precios[productoId])
        .map(({ productoId }: { productoId: string }) => productoId),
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

test("sin productos invita a verlos y no consulta la API", async () => {
  const fetch = responder({});
  render(<ContenidoDelCarrito />);
  await esperar();

  expect(screen.getByText("Tu carrito está vacío.")).toBeDefined();
  expect(screen.getByRole("link", { name: "Ver productos" }).getAttribute("href")).toBe(
    "/productos",
  );
  expect(fetch).not.toHaveBeenCalled();
});

test("muestra el precio de la API y recalcula al cambiar la cantidad", async () => {
  const fetch = responder({ olla });
  agregarAlCarrito("olla", 2);
  render(<ContenidoDelCarrito />);
  await esperar();

  const lista = within(screen.getByRole("list", { name: "Productos en el carrito" }));
  expect(lista.getByRole("link", { name: "Olla" }).getAttribute("href")).toBe("/productos/olla");
  expect(screen.getByText(/Total/).textContent).toBe("Total Q\u00a0200.00");
  expect(JSON.parse(String(fetch.mock.calls[0]?.[1]?.body))).toEqual({
    lineas: [{ productoId: "olla", cantidad: 2 }],
  });

  fireEvent.change(lista.getByRole("combobox", { name: "Cantidad de Olla" }), {
    target: { value: "5" },
  });
  await esperar();

  expect(leerCarrito()).toEqual([{ productoId: "olla", cantidad: 5 }]);
  expect(screen.getByText(/Total/).textContent).toBe("Total Q\u00a0500.00");
  expect(screen.getByRole("link", { name: "Continuar compra" }).getAttribute("href")).toBe("/pago");
});

test("quita lo que ya no se vende y lo avisa", async () => {
  responder({ olla });
  agregarAlCarrito("olla", 1);
  agregarAlCarrito("vieja", 1);
  render(<ContenidoDelCarrito />);
  await esperar();
  await esperar();

  expect(screen.getByRole("status").textContent).toBe(
    "Quitamos un producto que ya no está disponible.",
  );
  expect(leerCarrito()).toEqual([{ productoId: "olla", cantidad: 1 }]);
  expect(screen.getAllByRole("listitem")).toHaveLength(1);
});

test("el botón Quitar lo saca del carrito", async () => {
  responder({ olla });
  agregarAlCarrito("olla", 1);
  render(<ContenidoDelCarrito />);
  await esperar();

  fireEvent.click(screen.getByRole("button", { name: "Quitar Olla" }));
  await esperar();

  expect(leerCarrito()).toEqual([]);
  expect(screen.getByText("Tu carrito está vacío.")).toBeDefined();
});

test("si la API falla, se puede intentar de nuevo", async () => {
  vi.stubGlobal("fetch", async () => Response.json({}, { status: 500 }));
  agregarAlCarrito("olla", 1);
  render(<ContenidoDelCarrito />);
  await esperar();

  expect(screen.getByRole("alert").textContent).toContain("No pudimos cargar los precios");
  responder({ olla });
  fireEvent.click(screen.getByRole("button", { name: "Intentar de nuevo" }));
  await esperar();

  expect(screen.getByRole("link", { name: "Olla" })).toBeDefined();
});
