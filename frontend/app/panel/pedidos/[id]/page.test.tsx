import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { responder } from "../../../api-de-prueba";
import Page from "./page";

const consultar = vi.hoisted(() => vi.fn());
vi.mock("../../consultar", () => ({ consultar }));
const refresh = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));

// jsdom conoce <dialog>, pero no sabe abrirlo. La ventana real se prueba en el navegador.
beforeEach(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

const PEDIDO = {
  id: "7",
  numero: 1042,
  creadoEn: "2026-12-21T18:00:00Z",
  recibe: "Ana López",
  telefono: "55551234",
  direccion: "Zona 10",
  tienda: null,
  lineas: [{ productoId: "1", nombre: "Sartén", precio: 50, cantidad: 2, subtotal: 100 }],
  costoDeEnvio: 35,
  total: 135,
  estado: "Recibido",
  siguiente: "Preparando",
  sePuedeCancelar: true,
  cambios: [{ estado: "Recibido", fecha: "2026-12-21T18:00:00Z", responsable: null }],
};

async function abrir(rol: string, cambios: object = {}) {
  consultar.mockImplementation(async (ruta: string) =>
    ruta === "/sesion" ? { correo: "a@prueba.test", rol } : { ...PEDIDO, ...cambios },
  );
  render(await Page({ params: Promise.resolve({ id: "7" }) } as never));
}

const pulsar = (name: string) => fireEvent.click(screen.getByRole("button", { name }));

test("avanza enviando el estado que se vio como siguiente", async () => {
  const peticiones = responder(Response.json({}));
  await abrir("Colaborador");

  pulsar("Pasar a «Preparando»");

  await vi.waitFor(() => expect(refresh).toHaveBeenCalledOnce());
  expect(peticiones()).toEqual([["PUT", "/api/panel/pedidos/7/estado", { estado: "Preparando" }]]);
});

test("si otra persona ya lo cambió, avisa y muestra el estado actual", async () => {
  responder(Response.json({ detail: "El pedido ya cambió." }, { status: 409 }));
  await abrir("Colaborador");

  pulsar("Pasar a «Preparando»");

  expect((await screen.findByRole("alert")).textContent).toBe("El pedido ya cambió.");
  await vi.waitFor(() => expect(refresh).toHaveBeenCalledOnce());
});

test("cancela solo después de confirmar", async () => {
  const peticiones = responder(Response.json({}));
  await abrir("Administrador");

  pulsar("Cancelar pedido");
  pulsar("No, volver");
  expect(peticiones()).toEqual([]);

  pulsar("Cancelar pedido");
  pulsar("Sí, cancelar");
  await vi.waitFor(() => expect(refresh).toHaveBeenCalledOnce());
  expect(peticiones()).toEqual([["POST", "/api/panel/pedidos/7/cancelacion", undefined]]);
});

test.each([
  ["Colaborador", true],
  ["Administrador", false],
])("no ofrece cancelar a un %s si sePuedeCancelar es %s", async (rol, sePuedeCancelar) => {
  await abrir(rol, { sePuedeCancelar });

  expect(screen.queryByRole("button", { name: "Cancelar pedido" })).toBeNull();
});

test("muestra quién hizo cada cambio y no ofrece acciones si ya terminó", async () => {
  await abrir("Administrador", {
    estado: "Cancelado",
    siguiente: null,
    sePuedeCancelar: false,
    cambios: [
      ...PEDIDO.cambios,
      { estado: "Cancelado", fecha: "2026-12-21T19:00:00Z", responsable: "jefe@prueba.test" },
    ],
  });

  expect(screen.getByText("El cliente, al pagar")).toBeDefined();
  expect(screen.getByText("jefe@prueba.test")).toBeDefined();
  expect(screen.getByText("Este pedido ya terminó.")).toBeDefined();
  expect(screen.queryByRole("button", { name: /Pasar a|Cancelar/ })).toBeNull();
});
