// @vitest-environment node
import { expect, test, vi } from "vitest";
import Page from "./page";

vi.mock("./consultar", () => ({
  consultar: async (ruta: string) =>
    ruta === "/sesion"
      ? { correo: "admin@prueba.test", rol: "Administrador" }
      : { elementos: [], numero: 3, total: 40, paginas: 2 },
}));
vi.mock("next/navigation", () => ({
  redirect: (ruta: string) => {
    throw new Error(`redirige a ${ruta}`);
  },
}));

test("si la última página se quedó sin productos lleva a la anterior", async () => {
  const peticion = Page({
    params: Promise.resolve({}),
    searchParams: Promise.resolve({ pagina: "3" }),
  });

  await expect(peticion).rejects.toThrow("redirige a /panel?pagina=2");
});
