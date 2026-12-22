import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { responder } from "../../../../api-de-prueba";
import { guardarBorrador, leerBorrador } from "../../../borrador-de-reclamo";
import Page from "./page";

const { leerPedido, leerPedidos } = vi.hoisted(() => ({
  leerPedido: vi.fn(),
  leerPedidos: vi.fn(),
}));
vi.mock("../../consultar-cuenta", () => ({ leerPedido, leerPedidos }));
const replace = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));

afterEach(() => {
  cleanup();
  sessionStorage.clear();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

const crearPedido = (id: string, numero: number) => ({
  id,
  numero,
  creadoEn: "2026-12-21T18:00:00Z",
});

async function abrir(
  consulta: object = {},
  pedidos = [crearPedido("7", 1042), crearPedido("8", 1043)],
) {
  leerPedido.mockResolvedValue(pedidos[0]);
  leerPedidos.mockResolvedValue({ elementos: pedidos });
  render(await Page({ searchParams: Promise.resolve(consulta) } as never));
}

const escribir = (campo: string, value: string) =>
  fireEvent.change(screen.getByLabelText(campo), { target: { value } });

test("envía el reclamo del pedido elegido y lleva a la lista", async () => {
  const peticiones = responder(Response.json({}));
  await abrir();

  escribir("Pedido", "8");
  escribir("Motivo", "Entrega");
  escribir("¿Qué pasó?", "No ha llegado.");
  fireEvent.click(screen.getByRole("button", { name: "Enviar reclamo" }));

  await vi.waitFor(() => expect(replace).toHaveBeenCalledWith("/cuenta/reclamos"));
  expect(peticiones()).toEqual([
    [
      "POST",
      "/api/cuenta/pedidos/8/reclamos",
      { motivo: "Entrega", descripcion: "No ha llegado." },
    ],
  ]);
});

test("trae lo que preparó el asistente, sin enviarlo, y lo olvida al enviar", async () => {
  const peticiones = responder(Response.json({}));
  guardarBorrador({ motivo: "Garantia", descripcion: "Llegó rota." });
  await abrir({ pedido: "7" });

  expect(screen.getByLabelText("Motivo")).toHaveProperty("value", "Garantia");
  expect(screen.getByLabelText("¿Qué pasó?")).toHaveProperty("value", "Llegó rota.");
  expect(peticiones()).toEqual([]);

  fireEvent.click(screen.getByRole("button", { name: "Enviar reclamo" }));
  await vi.waitFor(() => expect(replace).toHaveBeenCalled());
  expect(leerBorrador()).toBeNull();
});

test("desde un pedido, ese ya está elegido", async () => {
  await abrir({ pedido: "7" });

  expect(leerPedido).toHaveBeenCalledWith("7", "/cuenta/reclamos/nuevo");
  expect(screen.getByLabelText("Pedido")).toHaveProperty("value", "7");
  expect(screen.queryByText(/Pedido 1043/)).toBeNull();
});

test("si ya hay uno sin cerrar, lo explica y conserva lo escrito", async () => {
  responder(Response.json({ detail: "Este pedido ya tiene un reclamo." }, { status: 409 }));
  await abrir({ pedido: "7" });
  escribir("Motivo", "Otro");
  escribir("¿Qué pasó?", "Algo más.");

  fireEvent.click(screen.getByRole("button", { name: "Enviar reclamo" }));

  expect((await screen.findByRole("alert")).textContent).toBe("Este pedido ya tiene un reclamo.");
  expect(screen.getByLabelText("¿Qué pasó?")).toHaveProperty("value", "Algo más.");
  expect(replace).not.toHaveBeenCalled();
});

test("sin compras no hay formulario", async () => {
  await abrir({}, []);

  expect(screen.getByText(/todavía no has comprado/)).toBeDefined();
  expect(screen.queryByRole("button", { name: "Enviar reclamo" })).toBeNull();
});

test("ignora un borrador dañado", () => {
  sessionStorage.setItem("borrador-de-reclamo", '{"motivo":"toString","descripcion":"x"}');
  expect(leerBorrador()).toBeNull();

  sessionStorage.setItem("borrador-de-reclamo", "{");
  expect(leerBorrador()).toBeNull();
});
