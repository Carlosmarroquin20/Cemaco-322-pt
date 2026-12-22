import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import Page from "./page";

const leerReclamos = vi.hoisted(() => vi.fn());
vi.mock("../consultar-cuenta", () => ({ leerReclamos }));

afterEach(cleanup);

const RECLAMO = {
  id: "9",
  numero: 12,
  pedidoId: "7",
  numeroDePedido: 1042,
  motivo: "Garantia",
  descripcion: "<b>Llegó rota</b>",
  creadoEn: "2026-12-21T18:00:00Z",
  estado: "EnRevision",
  respuesta: null,
  atendidoEn: "2026-12-21T19:00:00Z",
};

const abrir = async (...elementos: object[]) => {
  leerReclamos.mockResolvedValue({ elementos, numero: 1, total: elementos.length, paginas: 1 });
  render(await Page({ searchParams: Promise.resolve({}) } as never));
};

test("muestra cada reclamo con su estado, su pedido y el texto tal como se escribió", async () => {
  await abrir(RECLAMO);

  expect(screen.getByText("En revisión")).toBeDefined();
  expect(screen.getByRole("link", { name: "Pedido 1042" }).getAttribute("href")).toBe(
    "/cuenta/pedidos/7",
  );
  expect(screen.getByText("<b>Llegó rota</b>")).toBeDefined();
  expect(screen.queryByText("Respuesta de la tienda")).toBeNull();
});

test("al cerrarse muestra la respuesta", async () => {
  await abrir({ ...RECLAMO, estado: "Cerrado", respuesta: "La cambiamos." });

  expect(screen.getByRole("heading", { name: "Respuesta de la tienda" })).toBeDefined();
  expect(screen.getByText("La cambiamos.")).toBeDefined();
});

test("sin reclamos lo dice y permite abrir uno", async () => {
  await abrir();

  expect(screen.getByText("No has abierto reclamos.")).toBeDefined();
  expect(screen.getByRole("link", { name: "Abrir un reclamo" }).getAttribute("href")).toBe(
    "/cuenta/reclamos/nuevo",
  );
});
