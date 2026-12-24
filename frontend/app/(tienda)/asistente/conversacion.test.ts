import { afterEach, expect, test, vi } from "vitest";
import {
  consultar,
  MENSAJES_ENVIADOS,
  type Mensaje,
  productoDeLaRuta,
  TOTAL_CARACTERES_MAXIMOS,
} from "./conversacion";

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

test("recorta los mensajes más antiguos para respetar el tope total de caracteres", async () => {
  const fetch = vi.fn(async (_ruta: string, _opciones?: RequestInit) =>
    Response.json({ texto: "Listo", propuesta: null }),
  );
  vi.stubGlobal("fetch", fetch);
  const largo = "a".repeat(2000);
  const mensajes: Mensaje[] = [
    { rol: "asistente", texto: largo },
    { rol: "cliente", texto: "uno" },
    { rol: "asistente", texto: largo },
    { rol: "cliente", texto: "dos" },
    { rol: "asistente", texto: largo },
    { rol: "cliente", texto: "tres" },
  ];

  await consultar(mensajes, null);

  const enviados: { rol: string; texto: string }[] = JSON.parse(
    String(fetch.mock.calls[0]?.[1]?.body),
  ).mensajes;
  const total = enviados.reduce((suma, m) => suma + m.texto.length, 0);
  expect(total).toBeLessThanOrEqual(TOTAL_CARACTERES_MAXIMOS);
  expect(enviados.at(-1)).toEqual({ rol: "cliente", texto: "tres" });
});

test("descarta un reclamo con motivo desconocido o descripción vacía", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () =>
      Response.json({
        texto: "Ok",
        propuesta: null,
        reclamo: { motivo: "Inventado", descripcion: "Algo" },
      }),
    ),
  );

  const resultado = await consultar([{ rol: "cliente", texto: "Ayuda" }], null);

  expect(resultado.tipo).toBe("respuesta");
  if (resultado.tipo === "respuesta") expect(resultado.mensaje.reclamo).toBeUndefined();
});
