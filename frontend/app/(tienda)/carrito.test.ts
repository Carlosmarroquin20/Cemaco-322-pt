import { afterEach, expect, test, vi } from "vitest";
import {
  agregarAlCarrito,
  cambiarCantidad,
  interpretarCarrito,
  leerCarrito,
  quitarDelCarrito,
} from "./carrito";

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});

test("suma al mismo producto sin pasar de diez", () => {
  expect(agregarAlCarrito("olla", 4)).toBe(4);
  expect(agregarAlCarrito("vaso", 1)).toBe(1);
  expect(agregarAlCarrito("olla", 9)).toBe(10);

  expect(leerCarrito()).toEqual([
    { productoId: "olla", cantidad: 10 },
    { productoId: "vaso", cantidad: 1 },
  ]);
});

test("no acepta más de cincuenta productos distintos", () => {
  for (let numero = 0; numero < 50; numero++) agregarAlCarrito(`p${numero}`, 1);

  expect(agregarAlCarrito("otro", 1)).toBeNull();
  expect(agregarAlCarrito("p0", 1)).toBe(2);
  expect(leerCarrito()).toHaveLength(50);
});

test("cambia la cantidad y quita productos", () => {
  agregarAlCarrito("olla", 1);
  agregarAlCarrito("vaso", 1);
  agregarAlCarrito("taza", 1);

  cambiarCantidad("vaso", 3);
  quitarDelCarrito("olla", "taza");

  expect(leerCarrito()).toEqual([{ productoId: "vaso", cantidad: 3 }]);
});

test("avisa de cada cambio a quien lo esté mostrando", () => {
  const avisar = vi.fn();
  window.addEventListener("carrito-cambiado", avisar);

  agregarAlCarrito("olla", 1);
  quitarDelCarrito("olla");

  expect(avisar).toHaveBeenCalledTimes(2);
  window.removeEventListener("carrito-cambiado", avisar);
});

test.each([
  ["{", []],
  ['"olla"', []],
  [
    JSON.stringify([
      null,
      { productoId: "a", cantidad: 2, precio: 1 },
      { productoId: "b", cantidad: 0 },
      { productoId: "c", cantidad: 11 },
      { productoId: "d", cantidad: 1.5 },
      { productoId: 7, cantidad: 1 },
      { productoId: "a", cantidad: 5 },
    ]),
    [{ productoId: "a", cantidad: 2 }],
  ],
])("descarta lo guardado que no tiene sentido: %s", (texto, esperado) => {
  expect(interpretarCarrito(texto)).toEqual(esperado);
});

test("funciona aunque el navegador no deje guardar", () => {
  const bloqueado = () => {
    throw new DOMException("", "SecurityError");
  };
  vi.stubGlobal("localStorage", { getItem: bloqueado, setItem: bloqueado });

  expect(agregarAlCarrito("olla", 1)).toBe(1);
  expect(leerCarrito()).toEqual([]);
});
