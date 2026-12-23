import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { responder } from "../../api-de-prueba";
import Page from "./page";

const consultar = vi.hoisted(() => vi.fn());
vi.mock("../consultar", () => ({ consultar }));
vi.mock("next/navigation", () => ({ useRouter: () => ({}) }));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

async function cambiar(actual: string, nueva: string, repetida: string) {
  consultar.mockResolvedValue({ correo: "ana@prueba.test", rol: "Colaborador" });
  render(await Page());
  for (const [etiqueta, value] of [
    ["Contraseña actual", actual],
    ["Contraseña nueva", nueva],
    ["Repite la contraseña nueva", repetida],
  ] as const)
    fireEvent.input(screen.getByLabelText(etiqueta), { target: { value } });
  const boton = screen.getByRole("button", { name: "Cambiar contraseña" });
  // Si se envía antes de que cargue JavaScript, las contraseñas no terminan en la dirección.
  expect(boton.closest("form")?.method).toBe("post");
  fireEvent.click(boton);
}

test("un colaborador cambia su contraseña y el formulario queda vacío", async () => {
  const leerPeticiones = responder(new Response(null, { status: 204 }));

  await cambiar("clave-vieja", "clave-nueva-larga", "clave-nueva-larga");

  await screen.findByText(/^Contraseña cambiada/);
  expect(leerPeticiones()).toEqual([
    ["PUT", "/api/panel/contrasena", { actual: "clave-vieja", nueva: "clave-nueva-larga" }],
  ]);
  expect(screen.getByLabelText("Contraseña actual")).toHaveProperty("value", "");
});

test("si no la repite igual, no la envía", async () => {
  const leerPeticiones = responder();

  await cambiar("clave-vieja", "clave-nueva-larga", "clave-nueva-largo");

  expect(screen.getByRole("alert").textContent).toContain("no coinciden");
  expect(leerPeticiones()).toEqual([]);
});

test("si la actual es incorrecta, muestra el motivo de la API", async () => {
  responder(Response.json({ detail: "La contraseña actual es incorrecta." }, { status: 403 }));

  await cambiar("otra", "clave-nueva-larga", "clave-nueva-larga");

  expect((await screen.findByRole("alert")).textContent).toBe(
    "La contraseña actual es incorrecta.",
  );
});
