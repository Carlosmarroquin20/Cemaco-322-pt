import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { responder } from "../../api-de-prueba";
import { TarjetaDemo } from "./tarjeta-demo";

const NUMERO = "9322 0000 0000 0007";

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

async function confirmar(respuesta: Response) {
  const leerPeticiones = responder(respuesta);
  render(<TarjetaDemo tarjeta={{ ultimosCuatro: "0007", vence: "12/30", saldo: 10000 }} />);
  fireEvent.click(screen.getByRole("button", { name: "Ver datos completos" }));
  fireEvent.change(screen.getByLabelText("Confirma tu contraseña"), { target: { value: "clave" } });
  fireEvent.click(screen.getByRole("button", { name: "Ver por 30 segundos" }));
  await act(() => vi.advanceTimersByTimeAsync(0));
  return leerPeticiones;
}

test("muestra los datos con la contraseña y los oculta a los 30 segundos", async () => {
  const leerPeticiones = await confirmar(
    Response.json({ numero: "9322000000000007", vence: "12/30", cvv: "042" }),
  );

  expect(leerPeticiones()).toEqual([
    ["POST", "/api/cuenta/tarjeta/datos", { contrasena: "clave" }],
  ]);
  expect(screen.getByText(NUMERO)).toBeDefined();
  expect(screen.getByText("042")).toBeDefined();

  act(() => vi.advanceTimersByTime(29_000));
  expect(screen.getByText(NUMERO)).toBeDefined();
  act(() => vi.advanceTimersByTime(1_000));
  expect(screen.queryByText(NUMERO)).toBeNull();
  expect(screen.queryByText("042")).toBeNull();
  expect(screen.getByText("•••• •••• •••• 0007")).toBeDefined();
});

test("se pueden ocultar antes", async () => {
  await confirmar(Response.json({ numero: "9322000000000007", vence: "12/30", cvv: "042" }));

  fireEvent.click(screen.getByRole("button", { name: "Ocultar ahora" }));

  expect(screen.queryByText(NUMERO)).toBeNull();
});

test("explica el rechazo sin mostrar nada", async () => {
  await confirmar(Response.json({ detail: "Contraseña incorrecta." }, { status: 403 }));

  expect(screen.getByRole("alert").textContent).toBe("Contraseña incorrecta.");
  expect(screen.getByText("•••• •••• •••• 0007")).toBeDefined();
});
