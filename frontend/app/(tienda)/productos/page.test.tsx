import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import Page from "./page";

vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("no existe");
  },
}));

beforeEach(() => vi.stubEnv("API_URL", "http://api"));
afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

function responder(cuerpo: object, status = 200) {
  const fetch = vi.fn(async (ruta: string, _opciones?: RequestInit) =>
    ruta.endsWith("/api/categorias")
      ? Response.json([
          { id: "ollas", nombre: "Ollas y sartenes" },
          { id: "jardin", nombre: "Jardín" },
        ])
      : Response.json(cuerpo, { status }),
  );
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

const abrir = (consulta: Record<string, string> = {}) =>
  Page({ params: Promise.resolve({}), searchParams: Promise.resolve(consulta) });

const vacia = { elementos: [], numero: 1, total: 0, paginas: 0 };

test("muestra el nombre, el precio y la miniatura de cada producto", async () => {
  const olla = { id: "7", nombre: "Olla", precio: 1159.9, imagen: "a" };
  const sarten = { id: "8", nombre: "Sartén", precio: 90, imagen: "b" };
  responder({ elementos: [olla, sarten], numero: 1, total: 2, paginas: 1 });

  render(await abrir());

  const [primera, segunda] = screen.getAllByRole("listitem");
  expect(primera?.textContent).toBe("OllaQ\u00a01,159.90");
  expect(segunda?.textContent).toBe("SarténQ\u00a090.00");
  expect(primera && within(primera).getByRole("presentation").getAttribute("src")).toBe(
    "/api/productos/7/imagenes/a?miniatura=true",
  );
  expect(screen.getByText("2 productos disponibles de cocina y mesa.")).toBeDefined();
});

// Con la sesión del panel, la respuesta podría cambiar según quién mire.
test("consulta la API sin enviar cookies y sin que la dirección altere la consulta", async () => {
  const fetch = responder(vacia);

  await abrir({ pagina: "1&total=9" });

  expect(fetch.mock.calls).toEqual([
    ["http://api/api/categorias", { cache: "no-store" }],
    ["http://api/api/productos?pagina=1%26total%3D9", { cache: "no-store" }],
  ]);
});

test("cada producto lleva a su página", async () => {
  responder({
    elementos: [{ id: "7", nombre: "Olla", precio: 90, imagen: "a" }],
    numero: 1,
    total: 1,
    paginas: 1,
  });

  render(await abrir());

  expect(screen.getByRole("link", { name: /^Olla Q/ }).getAttribute("href")).toBe("/productos/7");
});

test("filtra por categoría, marca cuál es y no la pierde al cambiar de página", async () => {
  const producto = { id: "7", nombre: "Olla", precio: 90, imagen: "a" };
  const fetch = responder({ elementos: [producto], numero: 1, total: 30, paginas: 2 });

  render(await abrir({ categoria: "ollas" }));

  expect(fetch.mock.calls[1]?.[0]).toBe("http://api/api/productos?pagina=1&categoria=ollas");
  expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Ollas y sartenes");
  expect(screen.getByText("30 productos disponibles en Ollas y sartenes")).toBeDefined();
  const filtro = within(screen.getByRole("navigation", { name: "Categorías" }));
  expect(filtro.getAllByRole("link").map((enlace) => enlace.textContent)).toEqual([
    "Todas",
    "Ollas y sartenes",
    "Jardín",
  ]);
  expect(filtro.getByRole("link", { current: "page" }).textContent).toBe("Ollas y sartenes");
  expect(screen.getByRole("link", { name: "Siguiente" }).getAttribute("href")).toBe(
    "?categoria=ollas&pagina=2",
  );
});

test("busca, dice cuántos encontró y conserva la búsqueda al filtrar y al cambiar de página", async () => {
  const producto = { id: "7", nombre: "Olla", precio: 90, imagen: "a" };
  const fetch = responder({ elementos: [producto], numero: 1, total: 30, paginas: 2 });

  render(await abrir({ buscar: " olla & tapa ", categoria: "ollas" }));

  expect(fetch.mock.calls[1]?.[0]).toBe(
    "http://api/api/productos?pagina=1&buscar=olla+%26+tapa&categoria=ollas",
  );
  expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Resultados de «olla & tapa»");
  expect(screen.getByText("30 productos en Ollas y sartenes")).toBeDefined();
  const destinoDe = (name: string) => screen.getByRole("link", { name }).getAttribute("href");
  expect(destinoDe("Todas")).toBe("/productos?buscar=olla+%26+tapa");
  expect(destinoDe("Jardín")).toBe("/productos?buscar=olla+%26+tapa&categoria=jardin");
  expect(destinoDe("Siguiente")).toBe("?buscar=olla+%26+tapa&categoria=ollas&pagina=2");
});

test("si no encuentra nada lo dice y ofrece ver todo", async () => {
  responder(vacia);

  render(await abrir({ buscar: "perro" }));

  expect(screen.getByText(/No encontramos productos/)).toBeDefined();
  expect(screen.getByRole("link", { name: "Ver todos los productos" }).getAttribute("href")).toBe(
    "/productos",
  );

  cleanup();
  render(await abrir({ categoria: "jardin" }));

  expect(screen.getByText(/no hay productos disponibles en esta categoría/)).toBeDefined();
  expect(screen.getByRole("link", { name: "Ver todos los productos" }).getAttribute("href")).toBe(
    "/productos",
  );
});

test.each(["otra", "", "toString"])("la categoría «%s» no existe", async (categoria) => {
  const fetch = responder(vacia);

  await expect(abrir({ categoria })).rejects.toThrow("no existe");
  expect(fetch).toHaveBeenCalledOnce();
});

test("sin productos lo dice en vez de quedar en blanco", async () => {
  responder(vacia);

  render(await abrir());

  expect(screen.getByText(/no hay productos disponibles/)).toBeDefined();
});

test("una página que no existe no se muestra vacía", async () => {
  responder({ ...vacia, numero: 9, total: 30, paginas: 2 });
  await expect(abrir({ pagina: "9" })).rejects.toThrow("no existe");

  responder({}, 400);
  await expect(abrir({ pagina: "abc" })).rejects.toThrow("no existe");
});

test("si la API falla no finge que no hay productos", async () => {
  responder({}, 500);

  await expect(abrir()).rejects.toThrow("La API respondió 500");
});
