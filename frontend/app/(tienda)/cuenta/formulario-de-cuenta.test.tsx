import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { responder } from "../../api-de-prueba";
import { FormularioDeCuenta } from "./formulario-de-cuenta";

const replace = vi.fn();

beforeEach(() => vi.stubGlobal("location", { replace }));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  replace.mockReset();
});

function enviarFormulario(modo: "entrar" | "crear", respuesta: Response) {
  const leerPeticiones = responder(respuesta);
  render(<FormularioDeCuenta modo={modo} destino="/pago" />);
  fireEvent.change(screen.getByLabelText("Correo"), { target: { value: " ana@prueba.test " } });
  fireEvent.change(screen.getByLabelText("Contraseña"), { target: { value: "clave-de-prueba" } });
  fireEvent.click(
    screen.getByRole("button", { name: modo === "crear" ? "Crear cuenta" : "Entrar" }),
  );
  return leerPeticiones;
}

test.each([
  ["entrar", "/api/cuenta/sesion"],
  ["crear", "/api/cuenta"],
] as const)("%s envía los datos y sigue a donde se iba", async (modo, ruta) => {
  const leerPeticiones = enviarFormulario(modo, new Response(null, { status: 204 }));

  await vi.waitFor(() => expect(replace).toHaveBeenCalledWith("/pago"));
  expect(leerPeticiones()).toEqual([
    ["POST", ruta, { correo: "ana@prueba.test", contrasena: "clave-de-prueba" }],
  ]);
});

test("muestra el motivo si las credenciales no sirven", async () => {
  enviarFormulario("entrar", Response.json({ detail: "Correo incorrecto." }, { status: 401 }));

  expect((await screen.findByRole("alert")).textContent).toBe("Correo incorrecto.");
  expect(replace).not.toHaveBeenCalled();
});

test("muestra el error de cada campo", async () => {
  const errors = { correo: ["Correo malo."], contrasena: ["Contraseña corta."] };
  enviarFormulario("crear", Response.json({ errors }, { status: 400 }));

  expect(await screen.findByText("Correo malo.")).toBeDefined();
  expect(screen.getByText("Contraseña corta.")).toBeDefined();
  expect(screen.getByLabelText("Correo").getAttribute("aria-invalid")).toBe("true");
});

test("no pone la contraseña en la URL si se envía antes de que cargue JavaScript", () => {
  const { container } = render(<FormularioDeCuenta modo="entrar" destino="/cuenta" />);

  expect(container.querySelector("form")?.method).toBe("post");
});
