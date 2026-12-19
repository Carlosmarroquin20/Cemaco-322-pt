// @vitest-environment node
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { exigirSesion } from "./sesion";

vi.mock("next/headers", () => ({
  cookies: async () => ({ toString: () => "__Host-panel=abc" }),
}));
vi.mock("next/navigation", () => ({
  redirect: (ruta: string) => {
    throw new Error(`redirige a ${ruta}`);
  },
}));

beforeEach(() => vi.stubEnv("API_URL", "http://api"));
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

test("consulta la sesión con la cookie del navegador", async () => {
  const sesion = { correo: "admin@prueba.test", rol: "Administrador" };
  const fetch = vi.fn().mockResolvedValue(Response.json(sesion));
  vi.stubGlobal("fetch", fetch);

  expect(await exigirSesion()).toEqual(sesion);
  expect(fetch).toHaveBeenCalledWith("http://api/api/panel/sesion", {
    headers: { cookie: "__Host-panel=abc" },
  });
});

test("sin sesión lleva al login", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 401 })));

  await expect(exigirSesion()).rejects.toThrow("redirige a /panel/login");
});

test("si la API falla no muestra el panel", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("{}", { status: 500 })));

  await expect(exigirSesion()).rejects.toThrow("La API respondió 500");
});
