// @vitest-environment node
import { NextRequest } from "next/server";
import { expect, test } from "vitest";
import { proxy } from "./proxy";

function leerPolitica() {
  const respuesta = proxy(new NextRequest("http://localhost/panel/login"));
  return respuesta.headers.get("Content-Security-Policy") ?? "";
}

test("impide mostrar el sitio dentro de otro y ejecutar scripts sin nonce", () => {
  const politica = leerPolitica();

  expect(politica).toContain("frame-ancestors 'none'");
  expect(politica).toMatch(/script-src 'self' 'nonce-[\w-]{36}' 'strict-dynamic';/);
  expect(politica).not.toContain("unsafe");
});

test("usa un nonce distinto en cada petición", () => {
  expect(leerPolitica()).not.toBe(leerPolitica());
});
