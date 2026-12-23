// @vitest-environment node
import { once } from "node:events";
import { createServer, request } from "node:http";
import type { AddressInfo } from "node:net";
import { afterEach, expect, test } from "vitest";
import "./ip-del-visitante.mjs";

afterEach(() => {
  delete process.env.CONFIAR_CABECERA_IP;
});

async function consultarConCabeceras(headers: Record<string, string>) {
  const servidor = createServer((peticion, respuesta) => {
    respuesta.end(peticion.headers["x-forwarded-for"]);
  }).listen(0, "127.0.0.1");
  await once(servidor, "listening");
  const { port } = servidor.address() as AddressInfo;

  try {
    const peticion = request({ port, host: "127.0.0.1", headers }).end();
    const [respuesta] = await once(peticion, "response");
    let cuerpo = "";
    for await (const parte of respuesta) cuerpo += parte;
    return cuerpo;
  } finally {
    servidor.close();
  }
}

test("reemplaza la dirección que manda el visitante por la de su conexión", async () => {
  const ip = await consultarConCabeceras({
    "X-Forwarded-For": "9.9.9.9",
    "CF-Connecting-IP": "8.8.8.8",
  });

  expect(ip).toBe("127.0.0.1");
});

test("usa la cabecera del proxy cuando CONFIAR_CABECERA_IP está configurada", async () => {
  process.env.CONFIAR_CABECERA_IP = "CF-Connecting-IP";

  const ip = await consultarConCabeceras({
    "X-Forwarded-For": "9.9.9.9",
    "CF-Connecting-IP": "203.0.113.10",
  });

  expect(ip).toBe("203.0.113.10");
});

test("cae a la dirección de la conexión si falta la cabecera del proxy", async () => {
  process.env.CONFIAR_CABECERA_IP = "cf-connecting-ip";

  const ip = await consultarConCabeceras({ "X-Forwarded-For": "9.9.9.9" });

  expect(ip).toBe("127.0.0.1");
});
