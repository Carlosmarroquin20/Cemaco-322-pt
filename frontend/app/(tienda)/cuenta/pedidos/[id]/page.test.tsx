import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import Page from "./page";

const leerPedido = vi.hoisted(() => vi.fn());
vi.mock("../../consultar-cuenta", () => ({ leerPedido }));
const refresh = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  refresh.mockReset();
});

const FECHA = "2026-12-21T18:00:00Z";

async function abrir(estado: string, pasos: [string, string | null][]) {
  leerPedido.mockResolvedValue({
    id: "7",
    numero: 1042,
    creadoEn: FECHA,
    recibe: "Ana López",
    telefono: "55551234",
    direccion: "Zona 10",
    tienda: null,
    lineas: [],
    costoDeEnvio: 35,
    total: 135,
    ultimosCuatro: "4242",
    estado,
    pasos: pasos.map(([paso, fecha]) => ({ estado: paso, fecha })),
  });
  render(await Page({ params: Promise.resolve({ id: "7" }) } as never));
}

const EN_CURSO: [string, string | null][] = [
  ["Recibido", FECHA],
  ["Preparando", FECHA],
  ["EnCamino", null],
  ["Entregado", null],
];

test("señala el paso actual y los que faltan", async () => {
  await abrir("Preparando", EN_CURSO);

  expect(screen.getByRole("listitem", { current: "step" }).textContent).toContain("Preparando");
  expect(screen.getAllByText("Pendiente")).toHaveLength(2);
  expect(
    screen.getByRole("link", { name: "Tengo un problema con este pedido" }).getAttribute("href"),
  ).toBe("/cuenta/reclamos/nuevo?pedido=7");
});

test("se actualiza cada 15 segundos mientras le falten pasos", async () => {
  await abrir("Preparando", EN_CURSO);

  vi.advanceTimersByTime(30_000);

  expect(refresh).toHaveBeenCalledTimes(2);
});

test("no pide nada si la pestaña está oculta", async () => {
  vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
  await abrir("Preparando", EN_CURSO);

  vi.advanceTimersByTime(30_000);

  expect(refresh).not.toHaveBeenCalled();
});

test("uno cancelado dice que se devolvió el dinero y deja de actualizarse", async () => {
  await abrir("Cancelado", [
    ["Recibido", FECHA],
    ["Cancelado", FECHA],
  ]);

  vi.advanceTimersByTime(30_000);

  expect(screen.getByText(/devolvimos el dinero/)).toBeDefined();
  expect(screen.getByText("Total devuelto")).toBeDefined();
  expect(screen.queryByText(/Gracias por tu compra/)).toBeNull();
  expect(refresh).not.toHaveBeenCalled();
});
