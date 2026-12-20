import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import Page, { generateMetadata } from "./page";

vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("no existe");
  },
}));

const ID = "01a29166-d51e-78ab-b9ed-45ac5b5ca662";
const olla = {
  id: ID,
  nombre: "Olla",
  descripcion: "De 5 litros.\nCon tapadera.",
  precio: 1159.9,
  categoria: { id: "ollas", nombre: "Ollas y sartenes" },
  imagenes: ["a", "b"],
  similares: [{ id: "8", nombre: "Sartén", precio: 90, imagen: "c" }],
};

beforeEach(() => vi.stubEnv("API_URL", "http://api"));
afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

function responder(cuerpo: object, status = 200) {
  const fetch = vi.fn().mockResolvedValue(Response.json(cuerpo, { status }));
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

const propiedades = (id = ID) => ({
  params: Promise.resolve({ id }),
  searchParams: Promise.resolve({}),
});

test("muestra los datos del producto y sus similares", async () => {
  const fetch = responder(olla);

  render(await Page(propiedades()));

  // Sin cookies: con la sesión del panel, la respuesta podría cambiar según quién mire.
  expect(fetch).toHaveBeenCalledExactlyOnceWith(`http://api/api/productos/${ID}`, {
    cache: "no-store",
  });
  expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Olla");
  expect(screen.getByText(/Q\s?1,159\.90/)).toBeDefined();
  expect(screen.getByText(/De 5 litros/).textContent).toBe(olla.descripcion);
  expect(screen.getByRole("link", { name: "Ollas y sartenes" }).getAttribute("href")).toBe(
    "/productos?categoria=ollas",
  );
  const similares = within(screen.getByRole("region", { name: "Productos similares" }));
  expect(similares.getByRole("link", { name: /^Sartén/ }).getAttribute("href")).toBe(
    "/productos/8",
  );
});

test("el nombre aparece en la pestaña del navegador", async () => {
  responder(olla);

  expect((await generateMetadata(propiedades())).title).toBe("Olla | Cemaco 322 PT");
});

test("al elegir una miniatura cambia la foto principal", async () => {
  responder(olla);
  render(await Page(propiedades()));
  const leerPrincipal = () => screen.getByRole("img", { name: /^Olla/ });

  expect(leerPrincipal().getAttribute("src")).toBe(`/api/productos/${ID}/imagenes/a`);
  const segunda = screen.getByRole("button", { name: "Ver la foto 2" });
  fireEvent.click(segunda);

  expect(leerPrincipal().getAttribute("src")).toBe(`/api/productos/${ID}/imagenes/b`);
  expect(leerPrincipal().getAttribute("alt")).toBe("Olla, foto 2 de 2");
  expect(segunda.getAttribute("aria-pressed")).toBe("true");
});

test("al mover el puntero sobre la foto principal actualiza la zona de zoom", async () => {
  responder(olla);
  render(await Page(propiedades()));

  const marco = screen.getByRole("figure");
  vi.spyOn(marco, "getBoundingClientRect").mockReturnValue({
    left: 0,
    top: 0,
    width: 500,
    height: 500,
    right: 500,
    bottom: 500,
    x: 0,
    y: 0,
    toJSON: () => ({}),
  });

  fireEvent.mouseMove(marco, { clientX: 450, clientY: 50 });
  expect(marco.getAttribute("data-zx")).toBe("18");
  expect(marco.getAttribute("data-zy")).toBe("2");

  fireEvent.mouseLeave(marco);
  expect(marco.getAttribute("data-zx")).toBeNull();
  expect(marco.getAttribute("data-zy")).toBeNull();
});

test("con una sola foto y sin similares no deja partes vacías", async () => {
  responder({ ...olla, imagenes: ["a"], similares: [] });
  render(await Page(propiedades()));

  expect(screen.queryAllByRole("button", { name: /^Ver la foto/ })).toEqual([]);
  expect(screen.queryByText("Productos similares")).toBeNull();
});

test("agrega la cantidad elegida al carrito y lo confirma", async () => {
  responder(olla);
  render(await Page(propiedades()));

  fireEvent.change(screen.getByRole("combobox", { name: "Cantidad de Olla" }), {
    target: { value: "3" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Agregar al carrito" }));
  fireEvent.click(screen.getByRole("button", { name: "Agregar al carrito" }));

  expect(JSON.parse(localStorage.getItem("carrito") ?? "")).toEqual([
    { productoId: ID, cantidad: 6 },
  ]);
  expect(screen.getByRole("status").textContent).toBe("Tienes 6 en el carrito. Ver carrito");
  expect(screen.getByRole("link", { name: "Ver carrito" }).getAttribute("href")).toBe("/carrito");
  localStorage.clear();
});

test("muestra los enlaces de servicios a cemaco.com", async () => {
  responder(olla);
  render(await Page(propiedades()));

  const servicios = within(
    screen.getByRole("list", { name: "Información de servicios en cemaco.com" }),
  );
  expect(servicios.getByRole("link", { name: /Retirar en tienda/ }).getAttribute("href")).toBe(
    "https://www.cemaco.com/autoservicio",
  );
  expect(servicios.getByRole("link", { name: /Garantía total/ }).getAttribute("href")).toBe(
    "https://www.cemaco.com/garantia-total",
  );
  expect(servicios.getByRole("link", { name: /Métodos de pago/ }).getAttribute("href")).toBe(
    "https://www.cemaco.com/metodos-de-pago",
  );
});

test("un producto que no existe o se ocultó muestra la página de no encontrado", async () => {
  responder({}, 404);

  await expect(Page(propiedades())).rejects.toThrow("no existe");
});

// ".." convertiría la consulta en otra dirección de la API.
test.each(["abc", "..", `${ID}/imagenes`])("no consulta la API con «%s»", async (id) => {
  const fetch = responder(olla);

  await expect(Page(propiedades(id))).rejects.toThrow("no existe");
  expect(fetch).not.toHaveBeenCalled();
});

test("si la API falla no dice que el producto no existe", async () => {
  responder({}, 500);

  await expect(Page(propiedades())).rejects.toThrow("La API respondió 500");
});
