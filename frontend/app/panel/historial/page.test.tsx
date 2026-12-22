import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import Page from "./page";

const consultar = vi.hoisted(() => vi.fn());
vi.mock("../consultar", () => ({ consultar }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({}),
  notFound: () => {
    throw new Error("no existe");
  },
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const CAMBIO = {
  id: 3,
  fecha: "2026-12-21T18:00:00Z",
  responsable: "ana@prueba.test",
  accion: "Editar",
  elemento: "Producto",
  elementoId: "7",
  nombre: "Olla",
  detalles: ["Precio: Q90.00 → Q80.00", "Descripción"],
};

async function abrir(consulta: Record<string, string>, pagina: object, rol = "Administrador") {
  consultar.mockImplementation(async (ruta: string) =>
    ruta === "/sesion"
      ? { correo: "a@prueba.test", rol }
      : { elementos: [], numero: 1, total: 0, paginas: 0, ...pagina },
  );
  render(
    await Page({ params: Promise.resolve({}), searchParams: Promise.resolve(consulta) } as never),
  );
}

test("muestra quién hizo cada cambio, qué cambió y conserva el filtro al cambiar de página", async () => {
  await abrir({ elemento: "7" }, { elementos: [CAMBIO], total: 21, paginas: 2 });

  expect(consultar).toHaveBeenCalledWith("/historial?elemento=7&pagina=1");
  expect(screen.getByRole("cell", { name: "ana@prueba.test" })).toBeDefined();
  expect(screen.getByRole("cell", { name: "Editó" })).toBeDefined();
  expect(screen.getAllByRole("listitem").map((detalle) => detalle.textContent)).toEqual(
    CAMBIO.detalles,
  );
  expect(screen.getByRole("link", { name: "Olla" }).getAttribute("href")).toBe(
    "/panel/historial?elemento=7",
  );
  expect(screen.getByRole("link", { name: "Siguiente" }).getAttribute("href")).toBe(
    "?elemento=7&pagina=2",
  );
  expect(screen.getByRole("link", { name: "Ver todos los cambios" })).toBeDefined();
  expect(screen.getByRole("link", { name: "Historial" }).getAttribute("aria-current")).toBe("page");
});

test("sin cambios lo explica", async () => {
  await abrir({}, {});

  expect(screen.getByText("No hay cambios registrados.")).toBeDefined();
});

test("una página sin cambios no muestra un conteo", async () => {
  await abrir({ pagina: "10" }, { numero: 10, total: 5, paginas: 1 });

  expect(screen.queryByText(/^Mostrando/)).toBeNull();
});

test("para un colaborador no existe, ni se pide a la API", async () => {
  await expect(abrir({}, {}, "Colaborador")).rejects.toThrow("no existe");

  expect(consultar).toHaveBeenCalledTimes(1);
});
