// @vitest-environment node
import { once } from "node:events";
import { createServer, request } from "node:http";
import type { AddressInfo } from "node:net";
import { expect, test } from "vitest";
import "./ip-del-visitante.mjs";

test("reemplaza la dirección que manda el visitante por la de su conexión", async () => {
  const servidor = createServer((peticion, respuesta) => {
    respuesta.end(peticion.headers["x-forwarded-for"]);
  }).listen(0, "127.0.0.1");
  await once(servidor, "listening");
  const { port } = servidor.address() as AddressInfo;

  try {
    const peticion = request({
      port,
      host: "127.0.0.1",
      headers: { "X-Forwarded-For": "9.9.9.9" },
    }).end();
    const [respuesta] = await once(peticion, "response");
    let cuerpo = "";
    for await (const parte of respuesta) cuerpo += parte;

    expect(cuerpo).toBe("127.0.0.1");
  } finally {
    servidor.close();
  }
});
