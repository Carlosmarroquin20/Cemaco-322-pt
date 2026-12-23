import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { responder } from "../../api-de-prueba";
import Page from "./page";

const consultar = vi.hoisted(() => vi.fn());
vi.mock("../consultar", () => ({ consultar }));
const refresh = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh }),
  notFound: () => {
    throw new Error("no existe");
  },
}));

beforeEach(() => {
  // jsdom no implementa las ventanas de diálogo.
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
  vi.clearAllMocks();
});

const ADMINISTRADOR = {
  id: "1",
  correo: "admin@prueba.test",
  rol: "Administrador",
  suspendido: false,
};
const COLABORADOR = {
  id: "2",
  correo: "ana@prueba.test",
  rol: "Colaborador",
  suspendido: false,
};

async function abrir(usuarios: object[], rol = "Administrador") {
  consultar.mockImplementation(async (ruta: string) =>
    ruta === "/sesion" ? { correo: "admin@prueba.test", rol } : usuarios,
  );
  render(await Page());
}

function crear(correo: string, contrasena: string) {
  fireEvent.input(screen.getByLabelText("Correo"), { target: { value: correo } });
  fireEvent.input(screen.getByLabelText("Contraseña inicial"), { target: { value: contrasena } });
  fireEvent.click(screen.getByRole("button", { name: "Crear colaborador" }));
}

test("solo un colaborador se puede suspender, y se pide confirmarlo", async () => {
  const leerPeticiones = responder(Response.json({}));
  await abrir([ADMINISTRADOR, COLABORADOR]);

  expect(screen.queryByRole("button", { name: "Suspender admin@prueba.test" })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Suspender ana@prueba.test" }));
  expect(leerPeticiones()).toEqual([]);
  fireEvent.click(screen.getByRole("button", { name: "Sí, suspender" }));

  await waitFor(() => expect(refresh).toHaveBeenCalledOnce());
  expect(leerPeticiones()).toEqual([["PUT", "/api/panel/usuarios/2/suspension", undefined]]);
});

test("un suspendido se distingue y se reactiva", async () => {
  const leerPeticiones = responder(Response.json({}));
  await abrir([{ ...COLABORADOR, suspendido: true }]);

  expect(screen.getByText("Suspendido")).toBeDefined();
  fireEvent.click(screen.getByRole("button", { name: "Reactivar ana@prueba.test" }));

  await waitFor(() => expect(refresh).toHaveBeenCalledOnce());
  expect(leerPeticiones()).toEqual([["DELETE", "/api/panel/usuarios/2/suspension", undefined]]);
});

test("si no se puede suspender dice el motivo", async () => {
  responder(Response.json({ detail: "Esta cuenta cambió." }, { status: 409 }));
  await abrir([COLABORADOR]);

  fireEvent.click(screen.getByRole("button", { name: "Suspender ana@prueba.test" }));
  fireEvent.click(screen.getByRole("button", { name: "Sí, suspender" }));

  expect((await screen.findByRole("alert")).textContent).toBe("Esta cuenta cambió.");
  expect(refresh).not.toHaveBeenCalled();
});

test("crea un colaborador, vacía el formulario y actualiza la lista", async () => {
  const leerPeticiones = responder(Response.json(COLABORADOR));
  await abrir([ADMINISTRADOR]);

  crear(" ana@prueba.test ", "clave-inicial-de-prueba");

  await screen.findByText("ana@prueba.test ya puede entrar al panel.");
  expect(leerPeticiones()).toEqual([
    [
      "POST",
      "/api/panel/usuarios",
      { correo: "ana@prueba.test", contrasena: "clave-inicial-de-prueba" },
    ],
  ]);
  expect(screen.getByLabelText("Contraseña inicial")).toHaveProperty("value", "");
  expect(refresh).toHaveBeenCalledOnce();
});

test("si los datos no sirven, marca el campo y no borra lo escrito", async () => {
  responder(Response.json({ errors: { contrasena: ["Es muy corta."] } }, { status: 400 }));
  await abrir([ADMINISTRADOR]);

  crear("ana@prueba.test", "corta");

  await screen.findByText("Es muy corta.");
  expect(screen.getByLabelText("Contraseña inicial").getAttribute("aria-invalid")).toBe("true");
  expect(screen.getByLabelText("Correo")).toHaveProperty("value", "ana@prueba.test");
});

test("para un colaborador no existe, ni se pide a la API", async () => {
  await expect(abrir([], "Colaborador")).rejects.toThrow("no existe");

  expect(consultar).toHaveBeenCalledTimes(1);
});
