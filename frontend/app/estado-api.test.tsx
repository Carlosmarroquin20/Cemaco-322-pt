import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { EstadoApi } from "./estado-api";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

test("muestra que la API está disponible y la llama en el mismo dominio", async () => {
  const fetch = vi.fn().mockResolvedValue(new Response("Healthy"));
  vi.stubGlobal("fetch", fetch);

  render(<EstadoApi />);

  expect(await screen.findByText("API: disponible")).toBeDefined();
  expect(fetch).toHaveBeenCalledWith("/api/health/live", expect.anything());
});

test("muestra que la API no está disponible si responde con error", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 500 })));

  render(<EstadoApi />);

  expect(await screen.findByText("API: no disponible")).toBeDefined();
});

test("muestra que la API no está disponible si no hay conexión", async () => {
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));

  render(<EstadoApi />);

  expect(await screen.findByText("API: no disponible")).toBeDefined();
});
