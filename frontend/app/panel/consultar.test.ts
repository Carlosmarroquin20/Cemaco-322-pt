// @vitest-environment node
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { consultar } from "./consultar";

vi.mock("next/headers", () => ({
  cookies: async () => ({ toString: () => "__Host-panel=abc" }),
}));
vi.mock("next/navigation", () => ({
  redirect: (ruta: string) => {
    throw new Error(`redirige a ${ruta}`);
  },
  notFound: () => {
    throw new Error("no existe");
  },
}));

beforeEach(() => vi.stubEnv("API_URL", "http://api"));
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

function responder(respuesta: Response) {
  const fetch = vi.fn().mockResolvedValue(respuesta);
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

test("consulta la API con la cookie del navegador", async () => {
  const sesion = { correo: "admin@prueba.test", rol: "Administrador" };
  const fetch = responder(Response.json(sesion));

  expect(await consultar("/sesion")).toEqual(sesion);
  expect(fetch).toHaveBeenCalledWith("http://api/api/panel/sesion", {
    headers: { cookie: "__Host-panel=abc" },
  });
});

test("sin sesión lleva al login", async () => {
  responder(new Response(null, { status: 401 }));

  await expect(consultar("/productos")).rejects.toThrow("redirige a /panel/login");
});

test.each([400, 404])("una dirección que la API rechaza con %i no existe", async (status) => {
  responder(new Response("{}", { status }));

  await expect(consultar("/productos?pagina=abc")).rejects.toThrow("no existe");
});

test("si la API falla no muestra la página", async () => {
  responder(new Response("{}", { status: 500 }));

  await expect(consultar("/sesion")).rejects.toThrow("La API respondió 500");
});
