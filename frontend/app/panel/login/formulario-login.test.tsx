import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { FormularioLogin } from "./formulario-login";

const replace = vi.fn();

beforeEach(() => vi.stubGlobal("location", { replace }));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  replace.mockReset();
});

function enviarFormulario(respuesta: Response) {
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(Response.json({ token: "token-de-prueba" }))
    .mockResolvedValueOnce(respuesta);
  vi.stubGlobal("fetch", fetch);

  render(<FormularioLogin />);
  fireEvent.change(screen.getByLabelText("Correo"), { target: { value: "admin@prueba.test" } });
  fireEvent.change(screen.getByLabelText("Contraseña"), { target: { value: "clave-de-prueba" } });
  fireEvent.click(screen.getByRole("button", { name: "Entrar" }));
  return fetch;
}

test("entra con el token CSRF y lleva al panel", async () => {
  const fetch = enviarFormulario(new Response(null, { status: 204 }));

  await vi.waitFor(() => expect(replace).toHaveBeenCalledWith("/panel"));
  expect(fetch).toHaveBeenLastCalledWith("/api/panel/sesion", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      RequestVerificationToken: "token-de-prueba",
    },
    body: JSON.stringify({ correo: "admin@prueba.test", contrasena: "clave-de-prueba" }),
  });
});

test("muestra el motivo del rechazo y permite intentar de nuevo", async () => {
  enviarFormulario(Response.json({ detail: "Correo o contraseña incorrectos." }, { status: 401 }));

  expect((await screen.findByRole("alert")).textContent).toBe("Correo o contraseña incorrectos.");
  await screen.findByRole("button", { name: "Entrar" });
  expect(replace).not.toHaveBeenCalled();
});

test("muestra un error general si la API no responde como se espera", async () => {
  enviarFormulario(new Response("Internal Server Error", { status: 500 }));

  expect((await screen.findByRole("alert")).textContent).toContain("No se pudo iniciar sesión");
});

test("no pone la contraseña en la URL si se envía antes de que cargue JavaScript", () => {
  const { container } = render(<FormularioLogin />);

  expect(container.querySelector("form")?.method).toBe("post");
});
