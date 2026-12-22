import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { responder } from "../../../api-de-prueba";
import Page from "./page";

const consultar = vi.hoisted(() => vi.fn());
vi.mock("../../consultar", () => ({ consultar }));
const refresh = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

const RECLAMO = {
  id: "9",
  numero: 12,
  pedidoId: "7",
  numeroDePedido: 1042,
  recibe: "Ana López",
  motivo: "Garantia",
  descripcion: "<b>Llegó rota</b>",
  creadoEn: "2026-12-21T18:00:00Z",
  estado: "Abierto",
  respuesta: null,
  responsable: null,
  atendidoEn: null,
};

async function abrir(cambios: object = {}) {
  consultar.mockImplementation(async (ruta: string) =>
    ruta === "/sesion"
      ? { correo: "a@prueba.test", rol: "Colaborador" }
      : { ...RECLAMO, ...cambios },
  );
  render(await Page({ params: Promise.resolve({ id: "9" }) } as never));
}

const pulsar = (name: string) => fireEvent.click(screen.getByRole("button", { name }));

function escribirRespuesta(value: string) {
  fireEvent.change(screen.getByLabelText("Respuesta para el cliente"), { target: { value } });
}

test("un Colaborador lo empieza a revisar y muestra el texto tal como se escribió", async () => {
  const peticiones = responder(Response.json({}));
  await abrir();
  expect(screen.getByText("<b>Llegó rota</b>")).toBeDefined();

  pulsar("Empezar a revisar");

  await vi.waitFor(() => expect(refresh).toHaveBeenCalledOnce());
  expect(peticiones()).toEqual([["POST", "/api/panel/reclamos/9/revision", undefined]]);
});

test("lo cierra con la respuesta", async () => {
  const peticiones = responder(Response.json({}));
  await abrir({ estado: "EnRevision" });
  expect(screen.queryByRole("button", { name: "Empezar a revisar" })).toBeNull();

  escribirRespuesta("La cambiamos.");
  pulsar("Responder y cerrar");

  await vi.waitFor(() => expect(refresh).toHaveBeenCalledOnce());
  expect(peticiones()).toEqual([
    ["POST", "/api/panel/reclamos/9/respuesta", { respuesta: "La cambiamos." }],
  ]);
});

test("si la API rechaza la respuesta, dice por qué y no la borra", async () => {
  const errors = { respuesta: ["Escribe la respuesta."] };
  responder(Response.json({ errors }, { status: 400 }));
  await abrir();

  escribirRespuesta("   ");
  pulsar("Responder y cerrar");

  expect((await screen.findByRole("alert")).textContent).toBe("Escribe la respuesta.");
  expect(refresh).not.toHaveBeenCalled();
});

test("cerrado muestra la respuesta y quién la escribió, sin acciones", async () => {
  await abrir({
    estado: "Cerrado",
    respuesta: "La cambiamos.",
    responsable: "jefe@prueba.test",
    atendidoEn: "2026-12-21T19:00:00Z",
  });

  expect(screen.getByText("La cambiamos.")).toBeDefined();
  expect(screen.getByText(/jefe@prueba.test/)).toBeDefined();
  expect(screen.queryByRole("button", { name: /Responder|Empezar/ })).toBeNull();
});
