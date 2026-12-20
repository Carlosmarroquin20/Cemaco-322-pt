import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { Buscador } from "./buscador";

vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams({ buscar: "sartén" }),
}));

const olla = { id: "7", nombre: "Olla", precio: 249.9, imagen: "a" };

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  localStorage.clear();
});

function responder(...elementos: object[]) {
  const fetch = vi.fn(async (_ruta: string, _opciones?: RequestInit) =>
    Response.json({ elementos }),
  );
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

const campo = () => screen.getByRole("searchbox", { name: "Buscar productos" });
const escribir = (value: string) => fireEvent.input(campo(), { target: { value } });
const esperar = (ms = 250) => act(() => vi.advanceTimersByTimeAsync(ms));

test("envía la búsqueda a la página de productos y muestra la actual", () => {
  render(<Buscador />);

  const formulario = campo().closest("form");
  expect(formulario?.getAttribute("action")).toBe("/productos");
  expect(formulario?.method).toBe("get");
  expect(campo()).toMatchObject({ name: "buscar", value: "sartén", maxLength: 100 });
});

test("sugiere hasta cinco productos con su precio, y cada uno lleva a su página", async () => {
  responder(...[7, 8, 9, 10, 11, 12].map((id) => ({ ...olla, id: String(id) })));
  render(<Buscador />);

  escribir("olla");
  await esperar();

  const enlaces = screen.getAllByRole("link");
  expect(enlaces).toHaveLength(5);
  expect(enlaces[0]?.textContent).toBe("OllaQ\u00a0249.90");
  expect(enlaces[0]?.getAttribute("href")).toBe("/productos/7");
  expect(screen.getByRole("status").textContent).toContain("Sugerencias: 5");
});

test("consulta una sola vez, cuando se deja de escribir", async () => {
  const fetch = responder(olla);
  render(<Buscador />);

  escribir("o");
  await esperar();
  escribir("ol");
  await esperar(200);
  escribir("olla & tapa");
  await esperar();

  expect(fetch.mock.calls.map(([ruta]) => ruta)).toEqual(["/api/productos?buscar=olla+%26+tapa"]);
});

test("una respuesta atrasada no reemplaza a la del texto actual", async () => {
  const pendientes: ((respuesta: Response) => void)[] = [];
  vi.stubGlobal("fetch", () => new Promise<Response>((resolver) => pendientes.push(resolver)));
  render(<Buscador />);
  escribir("olla");
  await esperar();
  escribir("vaso");
  await esperar();

  pendientes[1]?.(Response.json({ elementos: [{ ...olla, nombre: "Vaso" }] }));
  await esperar(0);
  pendientes[0]?.(Response.json({ elementos: [olla] }));
  await esperar(0);

  expect(screen.getByRole("link").textContent).toContain("Vaso");
});

test("se recorren con las flechas y se cierran con Escape o al salir", async () => {
  responder(olla, { ...olla, id: "8", nombre: "Sartén" });
  render(<Buscador />);
  escribir("olla");
  await esperar();
  const [primera, segunda] = screen.getAllByRole("link");

  campo().focus();
  fireEvent.keyDown(campo(), { key: "ArrowDown" });
  expect(document.activeElement).toBe(primera);
  fireEvent.keyDown(primera as HTMLElement, { key: "ArrowDown" });
  expect(document.activeElement).toBe(segunda);
  fireEvent.keyDown(segunda as HTMLElement, { key: "ArrowUp" });
  expect(document.activeElement).toBe(primera);

  fireEvent.keyDown(primera as HTMLElement, { key: "Escape" });
  expect(screen.queryByRole("link")).toBeNull();
  expect(document.activeElement).toBe(campo());

  escribir("sartén");
  await esperar();
  expect(screen.getAllByRole("link")).toHaveLength(2);
  fireEvent.blur(campo());
  expect(screen.queryByRole("link")).toBeNull();
});

const buscar = (texto: string) => {
  escribir(texto);
  fireEvent.submit(campo());
};
const enlaces = () => screen.queryAllByRole("link").map((enlace) => enlace.textContent);

test("con el campo vacío muestra las últimas cinco búsquedas, sin repetir", () => {
  render(<Buscador />);
  for (const texto of ["uno", "vaso", "olla & tapa", "taza", "plato", "  ", "silla", "VASO "])
    buscar(texto);

  fireEvent.focus(campo());
  expect(enlaces()).toEqual([]);

  escribir("");
  expect(enlaces()).toEqual(["VASO", "silla", "plato", "taza", "olla & tapa"]);
  expect(screen.getAllByRole("link")[4]?.getAttribute("href")).toBe(
    "/productos?buscar=olla+%26+tapa",
  );

  escribir("o");
  expect(enlaces()).toEqual([]);
});

test("repetir una búsqueda reciente la pone de primera", () => {
  render(<Buscador />);
  buscar("olla");
  buscar("vaso");
  escribir("");

  const olla = screen.getByRole("link", { name: "olla" });
  olla.addEventListener("click", (evento) => evento.preventDefault());
  fireEvent.click(olla);
  expect(enlaces()).toEqual([]);

  fireEvent.focus(campo());
  expect(enlaces()).toEqual(["olla", "vaso"]);
});

test("las búsquedas recientes se pueden borrar, también con el teclado", () => {
  render(<Buscador />);
  buscar("olla");
  escribir("");

  const borrar = screen.getByRole("button", { name: "Borrar búsquedas recientes" });
  screen.getByRole("link").focus();
  fireEvent.keyDown(screen.getByRole("link"), { key: "ArrowDown" });
  expect(document.activeElement).toBe(borrar);
  fireEvent.click(borrar);

  expect(document.activeElement).toBe(campo());
  expect(localStorage).toHaveLength(0);
  fireEvent.focus(campo());
  expect(enlaces()).toEqual([]);
});

test.each(["{", '"olla"', "[1, null]"])("ignora un historial dañado: %s", (guardado) => {
  localStorage.setItem("busquedas-recientes", guardado);
  render(<Buscador />);

  escribir("");

  expect(enlaces()).toEqual([]);
});

test("busca aunque el navegador no deje guardar", () => {
  const bloqueado = () => {
    throw new DOMException("", "SecurityError");
  };
  vi.stubGlobal("localStorage", { getItem: bloqueado, setItem: bloqueado });
  render(<Buscador />);

  expect(() => buscar("olla")).not.toThrow();
  escribir("");
  expect(enlaces()).toEqual([]);
  vi.unstubAllGlobals();
});

test.each([
  ["la API falla", async () => Response.json({}, { status: 500 })],
  ["no hay conexión", async () => Promise.reject(new TypeError())],
])("si %s, deja de sugerir sin estorbar", async (_, fallar) => {
  responder(olla);
  render(<Buscador />);
  escribir("olla");
  await esperar();
  vi.stubGlobal("fetch", fallar);

  escribir("ollas");
  await esperar();

  expect(screen.queryByRole("link")).toBeNull();
  expect(campo()).toHaveProperty("disabled", false);
});

test("con el campo vacío muestra búsquedas populares solo de referencia visual", () => {
  render(<Buscador />);

  escribir("");

  expect(screen.getByText("Búsquedas populares")).toBeDefined();
  expect(screen.getByText("Ollas de presión")).toBeDefined();
  expect(enlaces()).toEqual([]);
});
