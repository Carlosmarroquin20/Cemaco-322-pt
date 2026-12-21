import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { agregarAlCarrito, leerCarrito } from "../carrito";
import { FormularioDePago } from "./formulario-de-pago";

const OPCIONES = {
  costoADomicilio: 35,
  tiendas: [{ nombre: "Zona 4", direccion: "7a avenida" }],
};

const replace = vi.fn();
let pagos: { intento: string; [campo: string]: unknown }[];

beforeEach(() => {
  pagos = [];
  vi.stubGlobal("location", { replace });
  agregarAlCarrito("olla", 2);
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.unstubAllGlobals();
  replace.mockReset();
});

/** Las respuestas son las del pago, en orden. El precio es el que tenga la API en cada consulta. */
function responder(precios: number[], ...respuestas: Response[]) {
  vi.stubGlobal("fetch", async (ruta: string, peticion?: RequestInit) => {
    if (ruta === "/api/carrito") {
      const precio = (precios.length > 1 ? precios.shift() : precios[0]) ?? 0;
      const linea = { productoId: "olla", nombre: "Olla", precio, imagen: "a", cantidad: 2 };
      return Response.json({
        lineas: [{ ...linea, subtotal: precio * 2 }],
        noDisponibles: [],
        total: precio * 2,
      });
    }
    if (ruta === "/api/cuenta/csrf") return Response.json({ token: "token" });
    pagos.push(JSON.parse(String(peticion?.body)));
    return respuestas.shift() ?? Response.error();
  });
  render(<FormularioDePago opciones={OPCIONES} />);
}

const escribir = (campo: string, value: string) =>
  fireEvent.change(screen.getByLabelText(campo), { target: { value } });

async function llenarYPagar() {
  const boton = await screen.findByRole("button", { name: /^Pagar/ });
  escribir("Quién recibe", "Ana");
  escribir("Teléfono", "5555-1234");
  escribir("Número de la tarjeta", "9322 0000 0000 0007");
  escribir("Vencimiento (MM/AA)", "12/30");
  escribir("CVV", "042");
  fireEvent.click(boton);
}

test("suma el envío, paga, vacía el carrito y abre el pedido", async () => {
  responder([100.1], Response.json({ id: "p1" }));
  await screen.findByRole("button", { name: "Pagar Q\u00a0235.20" });
  escribir("Dirección", "5a calle");
  await llenarYPagar();

  await vi.waitFor(() => expect(replace).toHaveBeenCalledWith("/cuenta/pedidos/p1"));
  expect(pagos).toEqual([
    {
      intento: expect.any(String),
      lineas: [{ productoId: "olla", cantidad: 2 }],
      entrega: { recibe: "Ana", telefono: "55551234", direccion: "5a calle", tienda: null },
      tarjeta: { numero: "9322000000000007", vence: "12/30", cvv: "042" },
      total: 235.2,
    },
  ]);
  expect(leerCarrito()).toEqual([]);
  expect(localStorage.getItem("intento-de-pago")).toBeNull();
});

test("al recoger en tienda no cobra envío ni pide dirección", async () => {
  responder([100], Response.json({ id: "p1" }));
  fireEvent.click(await screen.findByLabelText("Recoger en tienda (gratis)"));

  expect(screen.queryByLabelText("Dirección")).toBeNull();
  await llenarYPagar();

  await vi.waitFor(() => expect(pagos).toHaveLength(1));
  expect(pagos[0]).toMatchObject({ entrega: { direccion: null, tienda: "Zona 4" }, total: 200 });
});

test("al reintentar después de un fallo usa el mismo intento", async () => {
  responder([100], Response.error(), Response.json({ id: "p1" }));
  await llenarYPagar();
  await screen.findByRole("alert");
  fireEvent.click(screen.getByRole("button", { name: /^Pagar/ }));

  await vi.waitFor(() => expect(pagos).toHaveLength(2));
  expect(pagos[1]?.intento).toBe(pagos[0]?.intento);
});

test("si el precio cambió, avisa y muestra el total nuevo sin cobrar", async () => {
  responder([100, 120], Response.json({ detail: "El total cambió." }, { status: 409 }));
  await llenarYPagar();

  expect((await screen.findByRole("alert")).textContent).toBe("El total cambió.");
  expect(await screen.findByRole("button", { name: "Pagar Q\u00a0275.00" })).toBeDefined();
  expect(replace).not.toHaveBeenCalled();
  expect(leerCarrito()).toHaveLength(1);
});

test("muestra el error de cada campo", async () => {
  const errors = {
    "entrega.direccion": ["Escribe la dirección."],
    "tarjeta.cvv": ["El CVV debe tener 3 dígitos."],
  };
  responder([100], Response.json({ errors }, { status: 400 }));
  await llenarYPagar();

  expect(await screen.findByText("Escribe la dirección.")).toBeDefined();
  expect(screen.getByLabelText("CVV").getAttribute("aria-invalid")).toBe("true");
});

test("sin productos no muestra el pago", () => {
  localStorage.clear();
  responder([100]);

  expect(screen.getByRole("link", { name: "Ver productos" })).toBeDefined();
  expect(screen.queryByRole("button", { name: /^Pagar/ })).toBeNull();
});
