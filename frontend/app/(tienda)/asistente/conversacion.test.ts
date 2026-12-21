import { afterEach, expect, test, vi } from "vitest";
import { consultar, MENSAJES_ENVIADOS, type Mensaje, productoDeLaRuta } from "./conversacion";

afterEach(() => vi.unstubAllGlobals());

test("reconoce la página de un producto y nada más", () => {
  const id = "3f2a6c1e-8d4b-4c7a-9e1f-2b3c4d5e6f70";

  expect(productoDeLaRuta(`/productos/${id}`)).toBe(id);
  expect(productoDeLaRuta("/productos")).toBeNull();
  expect(productoDeLaRuta(`/productos/${id}/otra`)).toBeNull();
});

test("envía solo los últimos mensajes y nunca las tarjetas", async () => {
  const fetch = vi.fn(async (_ruta: string, _opciones?: RequestInit) =>
    Response.json({ texto: "Hola", propuesta: null }),
  );
  vi.stubGlobal("fetch", fetch);
  const propuesta = { lineas: [], total: 1 };
  const mensajes: Mensaje[] = Array.from({ length: MENSAJES_ENVIADOS + 3 }, (_, indice) => ({
    rol: indice % 2 === 0 ? "cliente" : "asistente",
    texto: `Mensaje ${indice}`,
    propuesta,
  }));

  await consultar(mensajes, null);

  const enviados = JSON.parse(String(fetch.mock.calls[0]?.[1]?.body)).mensajes;
  expect(enviados).toHaveLength(MENSAJES_ENVIADOS);
  expect(enviados.at(-1)).toEqual({ rol: "cliente", texto: `Mensaje ${MENSAJES_ENVIADOS + 2}` });
});
