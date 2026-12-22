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

async function abrir(consulta: Record<string, string>, pagina: object) {
  consultar.mockImplementation(async (ruta: string) =>
    ruta === "/sesion"
      ? { correo: "a@prueba.test", rol: "Colaborador" }
      : { elementos: [], numero: 1, total: 0, paginas: 0, ...pagina },
  );
  render(await Page({ searchParams: Promise.resolve(consulta) } as never));
}

test("un Colaborador ve cada reclamo con su motivo y estado, y conserva el filtro", async () => {
  const reclamo = {
    id: "9",
    numero: 12,
    numeroDePedido: 1042,
    recibe: "Ana López",
    motivo: "Garantia",
    creadoEn: "2026-12-21T18:00:00Z",
    estado: "EnRevision",
  };
  await abrir({ estado: "EnRevision" }, { elementos: [reclamo], total: 21, paginas: 2 });

  expect(consultar).toHaveBeenCalledWith("/reclamos?estado=EnRevision&pagina=1");
  expect(screen.getByRole("link", { name: "Reclamo 12" }).getAttribute("href")).toBe(
    "/panel/reclamos/9",
  );
  expect(screen.getByRole("cell", { name: "Garantía" })).toBeDefined();
  expect(screen.getByRole("cell", { name: "En revisión" })).toBeDefined();
  expect(screen.getByRole("link", { name: "Siguiente" }).getAttribute("href")).toBe(
    "?estado=EnRevision&pagina=2",
  );
});

test("si la página quedó vacía, lleva a la última que existe", async () => {
  await abrir({ estado: "Abierto", pagina: "2" }, { numero: 2, total: 20, paginas: 1 });

  expect(redirect).toHaveBeenCalledWith("/panel/reclamos?estado=Abierto&pagina=1");
});

test.each([
  [{}, "Todavía no hay reclamos."],
  [{ estado: "Cerrado" }, "No hay reclamos en este estado."],
])("sin reclamos lo explica (%o)", async (consulta, mensaje) => {
  await abrir(consulta as Record<string, string>, {});

  expect(screen.getByText(mensaje)).toBeDefined();
});
