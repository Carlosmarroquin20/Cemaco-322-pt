import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import Page from "./page";

const consultar = vi.hoisted(() => vi.fn());
vi.mock("../consultar", () => ({ consultar }));
vi.mock("next/navigation", () => ({ useRouter: () => ({}) }));

afterEach(cleanup);

test.each([
  ["Administrador", 1],
  ["Colaborador", 0],
])("un %s ve la lista y %i botones de eliminar", async (rol, botones) => {
  consultar.mockImplementation(async (ruta: string) =>
    ruta === "/sesion" ? { correo: "a@prueba.test", rol } : [{ id: "7", nombre: "Jardín" }],
  );

  render(await Page());

  expect(screen.getByRole("textbox", { name: "Nombre de Jardín" })).toHaveProperty(
    "value",
    "Jardín",
  );
  expect(screen.queryAllByRole("button", { name: "Eliminar Jardín" })).toHaveLength(botones);
});
