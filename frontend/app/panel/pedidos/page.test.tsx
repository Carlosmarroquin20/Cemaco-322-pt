import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import Page from "./page";

const consultar = vi.hoisted(() => vi.fn());
vi.mock("../consultar", () => ({ consultar }));
const redirect = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({}), redirect }));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const PEDIDO = {
  id: "7",
  numero: 1042,
  creadoEn: "2026-12-21T18:00:00Z",
  recibe: "Ana López",
  tienda: null,
  total: 135,
  estado: "EnCamino",
};

async function abrir(consulta: Record<string, string>, pagina: object) {
  consultar.mockImplementation(async (ruta: string) =>
    ruta === "/sesion"
      ? { correo: "a@prueba.test", rol: "Colaborador" }
      : { elementos: [], numero: 1, total: 0, paginas: 0, ...pagina },
  );
  render(
    await Page({ params: Promise.resolve({}), searchParams: Promise.resolve(consulta) } as never),
  );
}

test("muestra cada pedido con su estado y conserva el filtro al cambiar de página", async () => {
  await abrir({ estado: "EnCamino" }, { elementos: [PEDIDO], total: 21, paginas: 2 });

  expect(consultar).toHaveBeenCalledWith("/pedidos?estado=EnCamino&pagina=1");
  const enlace = screen.getByRole("link", { name: "Pedido 1042" });
  expect(enlace.getAttribute("href")).toBe("/panel/pedidos/7");
  expect(screen.getByRole("cell", { name: "En camino" })).toBeDefined();
  // Es solo del Administrador, y aquí entró un Colaborador.
  expect(screen.queryByRole("link", { name: "Historial" })).toBeNull();
  expect(screen.getByRole("link", { name: "En camino" }).getAttribute("aria-current")).toBe("page");
  expect(screen.getByRole("link", { name: "Siguiente" }).getAttribute("href")).toBe(
    "?estado=EnCamino&pagina=2",
  );
});

test("si la página quedó vacía, lleva a la última que existe", async () => {
  await abrir({ estado: "Recibido", pagina: "2" }, { numero: 2, total: 20, paginas: 1 });

  expect(redirect).toHaveBeenCalledWith("/panel/pedidos?estado=Recibido&pagina=1");
});

test.each([
  [{}, "Todavía no hay pedidos."],
  [{ estado: "Cancelado" }, "No hay pedidos en este estado."],
])("sin pedidos lo explica (%o)", async (consulta, mensaje) => {
  await abrir(consulta as Record<string, string>, {});

  expect(screen.getByText(mensaje)).toBeDefined();
});
