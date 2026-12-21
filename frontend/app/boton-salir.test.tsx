import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { BotonSalir } from "./boton-salir";

const replace = vi.fn();

beforeEach(() => vi.stubGlobal("location", { replace }));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  replace.mockReset();
});

function salir(status: number) {
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockResolvedValueOnce(Response.json({ token: "token-de-prueba" }))
      .mockResolvedValueOnce(new Response(null, { status })),
  );
  render(<BotonSalir sesion="/api/cuenta/sesion" destino="/cuenta/entrar" />);
  fireEvent.click(screen.getByRole("button", { name: "Salir" }));
}

test.each([204, 401])("lleva al login si la sesión terminó (%i)", async (status) => {
  salir(status);

  await vi.waitFor(() => expect(replace).toHaveBeenCalledWith("/cuenta/entrar"));
});

test("avisa si la sesión sigue abierta", async () => {
  salir(500);

  expect(await screen.findByRole("alert")).toBeDefined();
  expect(replace).not.toHaveBeenCalled();
});
