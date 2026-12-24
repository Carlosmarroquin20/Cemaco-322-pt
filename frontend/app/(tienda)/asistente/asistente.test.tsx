import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { leerBorrador } from "../borrador-de-reclamo";
import { leerCarrito } from "../carrito";
import { Asistente } from "./asistente";

const PRODUCTO = "3f2a6c1e-8d4b-4c7a-9e1f-2b3c4d5e6f70";
const OTRO_PRODUCTO = "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d";
const push = vi.hoisted(() => vi.fn());

vi.mock("next/navigation", () => ({
  usePathname: () => `/productos/${PRODUCTO}`,
  useRouter: () => ({ push }),
}));

afterEach(() => {
  cleanup();
  localStorage.clear();
  sessionStorage.clear();
  vi.unstubAllGlobals();
  push.mockReset();
});

const propuesta = {
  lineas: [
    { productoId: PRODUCTO, nombre: "Olla", precio: 250, imagen: "i", cantidad: 2, subtotal: 500 },
  ],
  total: 500,
};

function responder(respuesta: Response) {
  const fetch = vi.fn(async (_ruta: string, opciones?: RequestInit) =>
    opciones?.method === "POST" ? respuesta.clone() : Response.json({ disponible: true }),
  );
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

const esperar = () => act(() => new Promise((seguir) => setTimeout(seguir, 0)));

async function preguntar(texto: string) {
  render(<Asistente />);
  fireEvent.click(screen.getByRole("button", { name: "Asistente" }));
  await esperar();
  fireEvent.change(screen.getByLabelText("Tu mensaje"), { target: { value: texto } });
  fireEvent.click(screen.getByRole("button", { name: "Enviar" }));
  await esperar();
}

test("muestra la respuesta como texto y la propuesta con el precio de la API", async () => {
  const fetch = responder(Response.json({ texto: "<b>Te sugiero</b> esta olla", propuesta }));

  await preguntar("¿Qué olla me recomiendas?");

  const [, opciones] = fetch.mock.calls.find(([, opciones]) => opciones?.method === "POST") ?? [];
  expect(JSON.parse(String(opciones?.body))).toEqual({
    mensajes: [{ rol: "cliente", texto: "¿Qué olla me recomiendas?" }],
    productoId: PRODUCTO,
  });
  expect(screen.getByText("<b>Te sugiero</b> esta olla")).toBeDefined();
  const tarjetas = screen.getByRole("list", { name: "Productos sugeridos" });
  expect(within(tarjetas).getByText(/250\.00/)).toBeDefined();
  expect(screen.getByText(/Total: .*500\.00/)).toBeDefined();
});

test("agrega al carrito solo cuando el cliente pulsa el botón", async () => {
  responder(Response.json({ texto: "Mira esta", propuesta }));
  await preguntar("Quiero dos ollas");

  expect(leerCarrito()).toEqual([]);
  fireEvent.click(screen.getByRole("button", { name: "Agregar al carrito" }));

  expect(leerCarrito()).toEqual([{ productoId: PRODUCTO, cantidad: 2 }]);
  expect(screen.getByRole("button", { name: "Agregado" })).toHaveProperty("disabled", true);
});

test("un reclamo preparado no se envía: lleva al formulario con el texto", async () => {
  const reclamo = { motivo: "Garantia", descripcion: "La olla llegó rota." };
  const fetch = responder(Response.json({ texto: "Revísalo", propuesta: null, reclamo }));
  await preguntar("Mi olla llegó rota");
  const llamadas = fetch.mock.calls.length;

  const enlace = screen.getByRole("link", { name: "Revisar y enviar" });
  expect(enlace.getAttribute("href")).toBe("/cuenta/reclamos/nuevo");
  // jsdom no sabe cambiar de página.
  enlace.addEventListener("click", (evento) => evento.preventDefault());
  fireEvent.click(enlace);

  expect(leerBorrador()).toEqual(reclamo);
  expect(fetch.mock.calls.length).toBe(llamadas);
});

test("si llega al límite, avisa y devuelve la pregunta al campo", async () => {
  responder(new Response(null, { status: 429 }));

  await preguntar("Hola");

  expect(screen.getByRole("alert").textContent).toContain("muchos mensajes");
  expect(screen.getByLabelText("Tu mensaje")).toHaveProperty("value", "Hola");
});

test("si hay mucha demanda, avisa y deja reintentar", async () => {
  responder(new Response(null, { status: 503, headers: { "Retry-After": "10" } }));

  await preguntar("Busco una olla");

  expect(screen.getByRole("alert").textContent).toContain("muchas consultas");
  expect(screen.getByLabelText("Tu mensaje")).toHaveProperty("value", "Busco una olla");
  expect(screen.getByRole("button", { name: "Enviar" })).toHaveProperty("disabled", false);
});

test("sin asistente disponible, no deja escribir", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => Response.json({ disponible: false })),
  );
  render(<Asistente />);

  fireEvent.click(screen.getByRole("button", { name: "Asistente" }));
  await esperar();

  expect(screen.getByRole("alert").textContent).toContain("no está disponible");
  expect(screen.getByLabelText("Tu mensaje")).toHaveProperty("disabled", true);
});

test("inicia una nueva conversación sin conservar los mensajes anteriores", async () => {
  const fetch = responder(Response.json({ texto: "Claro, te ayudo.", propuesta: null }));
  await preguntar("Busco una sartén");

  expect(screen.getByText("Busco una sartén")).toBeDefined();
  fireEvent.click(screen.getByRole("button", { name: "Nueva conversación" }));

  expect(screen.queryByText("Busco una sartén")).toBeNull();
  expect(screen.queryByRole("button", { name: "Nueva conversación" })).toBeNull();

  fireEvent.change(screen.getByLabelText("Tu mensaje"), { target: { value: "Busco vasos" } });
  fireEvent.click(screen.getByRole("button", { name: "Enviar" }));
  await esperar();

  const llamadasPost = fetch.mock.calls.filter(([, opciones]) => opciones?.method === "POST");
  const ultima = JSON.parse(String(llamadasPost.at(-1)?.[1]?.body));
  expect(ultima.mensajes).toEqual([{ rol: "cliente", texto: "Busco vasos" }]);
});

test("lleva a la página del producto cuando el asistente devuelve abrirProductoId", async () => {
  responder(
    Response.json({
      texto: "Te llevo a su página.",
      propuesta: null,
      abrirProductoId: OTRO_PRODUCTO,
    }),
  );
  await preguntar("Sí, llévame a esa cafetera");

  expect(push).toHaveBeenCalledExactlyOnceWith(`/productos/${OTRO_PRODUCTO}`);
  expect(screen.getByRole("dialog")).toBeDefined();
});

test("en celular cierra el chat al abrir un producto y muestra contexto cuando se ve uno", async () => {
  vi.stubGlobal("matchMedia", () => ({ matches: true }));
  responder(
    Response.json({
      texto: "Te llevo a su página.",
      propuesta: null,
      abrirProductoId: OTRO_PRODUCTO,
    }),
  );
  render(<Asistente />);

  fireEvent.click(screen.getByRole("button", { name: "Asistente" }));
  await esperar();
  expect(screen.getByText(/Viendo este producto/)).toBeDefined();
  expect(screen.getByRole("button", { name: "¿Qué me cuentas de este producto?" })).toBeDefined();

  fireEvent.change(screen.getByLabelText("Tu mensaje"), { target: { value: "Llévame" } });
  fireEvent.click(screen.getByRole("button", { name: "Enviar" }));
  await esperar();

  expect(push).toHaveBeenCalledExactlyOnceWith(`/productos/${OTRO_PRODUCTO}`);
  expect(screen.queryByRole("dialog")).toBeNull();
});

test("en celular cierra el chat al pulsar el enlace de un producto sugerido", async () => {
  vi.stubGlobal("matchMedia", () => ({ matches: true }));
  responder(Response.json({ texto: "Mira esta olla", propuesta }));
  await preguntar("Busco una olla");

  const enlace = screen.getByRole("link", { name: "Olla" });
  enlace.addEventListener("click", (evento) => evento.preventDefault());
  fireEvent.click(enlace);

  expect(screen.queryByRole("dialog")).toBeNull();
});

test("permite enviar una pregunta rápida con un solo clic", async () => {
  const fetch = responder(Response.json({ texto: "Aquí tienes opciones.", propuesta: null }));
  render(<Asistente />);

  fireEvent.click(screen.getByRole("button", { name: "Asistente" }));
  await esperar();
  fireEvent.click(screen.getByRole("button", { name: "Ollas y sartenes" }));
  await esperar();

  const llamadasPost = fetch.mock.calls.filter(([, opciones]) => opciones?.method === "POST");
  const cuerpo = JSON.parse(String(llamadasPost[0]?.[1]?.body));
  expect(cuerpo.mensajes).toEqual([{ rol: "cliente", texto: "Ollas y sartenes" }]);
  expect(screen.queryByRole("button", { name: "Electrodomésticos bajo Q400" })).toBeNull();
});

test("al cerrar con Escape devuelve el foco al botón del asistente", async () => {
  responder(Response.json({ texto: "Hola", propuesta: null }));
  render(<Asistente />);

  fireEvent.click(screen.getByRole("button", { name: "Asistente" }));
  await esperar();
  expect(document.activeElement).toBe(screen.getByLabelText("Tu mensaje"));

  fireEvent.keyDown(window, { key: "Escape" });

  expect(document.activeElement).toBe(screen.getByRole("button", { name: "Asistente" }));
});

test("no envía al pulsar Enter mientras el teclado móvil está componiendo una palabra", async () => {
  const fetch = responder(Response.json({ texto: "Hola", propuesta: null }));
  render(<Asistente />);

  fireEvent.click(screen.getByRole("button", { name: "Asistente" }));
  await esperar();
  const campo = screen.getByLabelText("Tu mensaje");
  fireEvent.change(campo, { target: { value: "café" } });
  fireEvent.keyDown(campo, { key: "Enter", isComposing: true });
  await esperar();

  const llamadasPost = fetch.mock.calls.filter(([, opciones]) => opciones?.method === "POST");
  expect(llamadasPost).toHaveLength(0);
});
