import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { AccesoALaCuenta } from "./acceso-a-la-cuenta";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const responder = (respuesta: Response) =>
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(respuesta));

test("con sesión lleva a la cuenta", async () => {
  responder(Response.json({ correo: "ana@prueba.test" }));
  render(<AccesoALaCuenta />);

  const enlace = await screen.findByRole("link", { name: "Mi cuenta" });
  expect(enlace.getAttribute("href")).toBe("/cuenta");
});

test.each([
  ["no hay sesión", () => Response.json({ correo: null })],
  ["la API falla", () => new Response("Internal Server Error", { status: 500 })],
])("si %s lleva a iniciarla", async (_, crear) => {
  responder(crear());
  render(<AccesoALaCuenta />);

  // Espera a que termine la consulta: antes de eso siempre dice "Iniciar sesión".
  await new Promise((listo) => setTimeout(listo));
  expect(screen.getByRole("link", { name: "Iniciar sesión" }).getAttribute("href")).toBe(
    "/cuenta/entrar",
  );
});

test("vuelve a comprobar la sesión al regresar del historial del navegador", async () => {
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(Response.json({ correo: null }))
    .mockResolvedValueOnce(Response.json({ correo: "ana@prueba.test" }));
  vi.stubGlobal("fetch", fetch);
  render(<AccesoALaCuenta />);

  await new Promise((listo) => setTimeout(listo));
  expect(screen.getByRole("link", { name: "Iniciar sesión" })).toBeDefined();

  act(() => {
    window.dispatchEvent(new Event("pageshow"));
  });

  const enlace = await screen.findByRole("link", { name: "Mi cuenta" });
  expect(enlace.getAttribute("href")).toBe("/cuenta");
});
