import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { BotonEliminar } from "./boton-eliminar";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));

// jsdom conoce <dialog>, pero no sabe abrirlo. La ventana real se prueba en el navegador.
beforeEach(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  refresh.mockReset();
});

function abrir(respuesta: Response) {
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(Response.json({ token: "token-de-prueba" }))
    .mockResolvedValueOnce(respuesta);
  vi.stubGlobal("fetch", fetch);
  render(<BotonEliminar ruta="/api/panel/productos/7" nombre="Sartén" consecuencia="Se irá." />);
  fireEvent.click(screen.getByRole("button", { name: "Eliminar Sartén" }));
  return fetch;
}

const confirmar = () => fireEvent.click(screen.getByRole("button", { name: "Sí, eliminar" }));

test("no elimina sin confirmar", () => {
  const fetch = abrir(new Response(null, { status: 204 }));

  fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));

  expect(screen.queryByRole("dialog")).toBeNull();
  expect(fetch).not.toHaveBeenCalled();
});

test.each([204, 404])("al confirmar elimina y actualiza la lista (%i)", async (status) => {
  const fetch = abrir(new Response(null, { status }));

  confirmar();

  await vi.waitFor(() => expect(refresh).toHaveBeenCalledOnce());
  expect(fetch).toHaveBeenLastCalledWith(
    "/api/panel/productos/7",
    expect.objectContaining({ method: "DELETE" }),
  );
});

test.each([
  [403, "No tienes permiso para realizar esta acción."],
  [401, "Tu sesión terminó"],
  [500, "No se pudo eliminar"],
])("si la API responde %i lo dice y no actualiza la lista", async (status, mensaje) => {
  abrir(Response.json({}, { status }));

  confirmar();

  expect((await screen.findByRole("alert")).textContent).toContain(mensaje);
  expect(refresh).not.toHaveBeenCalled();
});

test("al cancelar limpia el error anterior si se vuelve a abrir", async () => {
  abrir(Response.json({ detail: "Tiene productos." }, { status: 409 }));

  confirmar();
  expect((await screen.findByRole("alert")).textContent).toBe("Tiene productos.");

  fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
  fireEvent.click(screen.getByRole("button", { name: "Eliminar Sartén" }));
  expect(screen.queryByRole("alert")).toBeNull();
});
