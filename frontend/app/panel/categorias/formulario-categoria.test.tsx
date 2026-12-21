import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { responder } from "../../api-de-prueba";
import { FormularioCategoria } from "./formulario-categoria";

const refresh = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  refresh.mockReset();
});

const jardin = { id: "7", nombre: "Jardín" };

function escribirYGuardar(nombre: string) {
  fireEvent.input(screen.getByRole("textbox"), { target: { value: nombre } });
  fireEvent.click(screen.getByRole("button"));
}

test("agrega una categoría, vacía el campo y actualiza la lista", async () => {
  const leerPeticiones = responder(Response.json(jardin, { status: 201 }));
  render(<FormularioCategoria />);

  escribirYGuardar("Jardín");

  await screen.findByText("Categoría agregada.");
  expect(leerPeticiones()).toEqual([["POST", "/api/panel/categorias", { nombre: "Jardín" }]]);
  expect(screen.getByRole("textbox")).toHaveProperty("value", "");
  expect(refresh).toHaveBeenCalledOnce();
});

test("cambia el nombre de una categoría", async () => {
  const leerPeticiones = responder(Response.json({ ...jardin, nombre: "Patio" }));
  render(<FormularioCategoria categoria={jardin} />);

  escribirYGuardar("Patio");

  await screen.findByText("Nombre guardado.");
  expect(leerPeticiones()).toEqual([["PUT", "/api/panel/categorias/7", { nombre: "Patio" }]]);
  expect(refresh).toHaveBeenCalledOnce();
});

test.each([
  [400, { errors: { nombre: ["Escribe el nombre."] } }, "Escribe el nombre."],
  [409, { detail: "Ya existe una categoría con ese nombre." }, "Ya existe una categoría"],
  [401, {}, "Tu sesión terminó"],
])(
  "si la API responde %i dice el motivo y no borra lo escrito",
  async (status, cuerpo, mensaje) => {
    responder(Response.json(cuerpo, { status }));
    render(<FormularioCategoria />);

    escribirYGuardar("Jardín");

    expect((await screen.findByRole("alert")).textContent).toContain(mensaje);
    expect(screen.getByRole("textbox")).toHaveProperty("value", "Jardín");
    expect(refresh).not.toHaveBeenCalled();
  },
);
