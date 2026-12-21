import { afterEach, expect, test } from "vitest";
import { leerIntento, olvidarIntento } from "./intento-de-pago";

afterEach(() => localStorage.clear());

test("es el mismo mientras el carrito no cambie", () => {
  const intento = leerIntento("carrito A");

  expect(leerIntento("carrito A")).toBe(intento);
  expect(leerIntento("carrito B")).not.toBe(intento);
});

test("después de pagar, el mismo carrito es otra compra", () => {
  const intento = leerIntento("carrito A");
  olvidarIntento();

  expect(leerIntento("carrito A")).not.toBe(intento);
});

test("si lo guardado está dañado, crea uno nuevo", () => {
  localStorage.setItem("intento-de-pago", "{");

  expect(leerIntento("carrito A")).toMatch(/^[0-9a-f-]{36}$/);
});
