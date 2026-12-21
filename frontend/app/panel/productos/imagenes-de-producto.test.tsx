import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { responder } from "../../api-de-prueba";
import { categorias, publicado } from "../producto-de-prueba";
import { EditarProducto } from "./editar-producto";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));

beforeEach(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const pulsar = (nombre: string) => fireEvent.click(screen.getByRole("button", { name: nombre }));
const leerImagenes = () =>
  screen
    .getAllByRole("img")
    .map((imagen) => imagen.getAttribute("src")?.match(/(\w+)\?miniatura=true$/)?.[1]);

function elegir(bytes: number) {
  const archivo = new File([new Uint8Array(bytes)], "foto.jpg", { type: "image/jpeg" });
  fireEvent.change(screen.getByLabelText("Agregar imagen"), { target: { files: [archivo] } });
  return archivo;
}

test("sube el archivo tal cual, lo muestra y dice si el producto quedó publicado", async () => {
  const sinImagen = { ...publicado, imagenes: [], visibleEnTienda: false };
  const leerPeticiones = responder(Response.json({ ...publicado, imagenes: ["a"], version: 2 }));
  render(<EditarProducto inicial={sinImagen} categorias={categorias} />);
  expect(screen.getByText("En la tienda: No publicado: sin imagen")).toBeDefined();

  const archivo = elegir(5 * 1024 * 1024);

  await screen.findByText("En la tienda: Publicado");
  expect(leerImagenes()).toEqual(["a"]);
  expect(leerPeticiones()).toEqual([
    ["POST", "/api/panel/productos/7/imagenes?version=1", archivo],
  ]);
});

test("no envía una imagen de más de 5 MB", () => {
  const leerPeticiones = responder();
  render(<EditarProducto inicial={publicado} categorias={categorias} />);

  elegir(5 * 1024 * 1024 + 1);

  expect(screen.getByRole("alert").textContent).toBe("La imagen pesa más de 5 MB.");
  expect(leerPeticiones()).toEqual([]);
});

test("mueve una imagen y no ofrece salirse de la lista", async () => {
  const leerPeticiones = responder(
    Response.json({ ...publicado, imagenes: ["b", "a", "c"], version: 2 }),
    Response.json({ ...publicado, imagenes: ["b", "c", "a"], version: 3 }),
  );
  render(
    <EditarProducto
      inicial={{ ...publicado, imagenes: ["a", "b", "c"] }}
      categorias={categorias}
    />,
  );
  const primero = screen.getByRole("button", { name: "Mover antes la imagen 1" });
  const ultimo = screen.getByRole("button", { name: "Mover después la imagen 3" });
  expect([primero, ultimo].map((boton) => (boton as HTMLButtonElement).disabled)).toEqual([
    true,
    true,
  ]);

  pulsar("Mover antes la imagen 2");
  await vi.waitFor(() => expect(leerImagenes()).toEqual(["b", "a", "c"]));
  pulsar("Mover después la imagen 2");
  await vi.waitFor(() => expect(leerImagenes()).toEqual(["b", "c", "a"]));

  expect(leerPeticiones()).toEqual([
    ["PUT", "/api/panel/productos/7/imagenes?version=1", ["b", "a", "c"]],
    ["PUT", "/api/panel/productos/7/imagenes?version=2", ["b", "c", "a"]],
  ]);
});

test("pregunta antes de quitar una imagen", async () => {
  const leerPeticiones = responder(Response.json({ ...publicado, imagenes: ["a"], version: 2 }));
  render(<EditarProducto inicial={publicado} categorias={categorias} />);

  pulsar("Quitar la imagen 2");
  expect(screen.getByRole("dialog", { name: "¿Quitar la imagen 2?" })).toBeDefined();
  pulsar("Cancelar");
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(leerPeticiones()).toEqual([]);

  pulsar("Quitar la imagen 2");
  pulsar("Sí, quitar");
  await vi.waitFor(() => expect(leerImagenes()).toEqual(["a"]));
  expect(leerPeticiones()).toEqual([
    ["DELETE", "/api/panel/productos/7/imagenes/b?version=1", undefined],
  ]);
});

test("muestra el motivo si la API rechaza la imagen", async () => {
  responder(
    Response.json({ detail: "Solo se aceptan imágenes JPG, PNG o WebP." }, { status: 400 }),
  );
  render(<EditarProducto inicial={publicado} categorias={categorias} />);

  elegir(10);

  expect((await screen.findByRole("alert")).textContent).toContain("Solo se aceptan imágenes");
  expect(leerImagenes()).toEqual(["a", "b"]);
  expect(screen.getByLabelText("Agregar imagen")).toHaveProperty("disabled", false);
});

// Sin esto, guardar el formulario después de subir una imagen daría un falso aviso de edición simultánea.
test("subir una imagen no borra lo escrito, y después se guarda con la versión nueva", async () => {
  let terminar = (_respuesta: Response) => {};
  const subida = new Promise<Response>((resolver) => {
    terminar = resolver;
  });
  const leerPeticiones = responder(subida, Response.json({ ...publicado, version: 3 }));
  render(<EditarProducto inicial={publicado} categorias={categorias} />);
  const guardar = screen.getByRole("button", { name: "Guardar" });
  fireEvent.input(screen.getByLabelText("Nombre"), { target: { value: "Sartén grande" } });

  elegir(10);
  // Mientras sube, guardar usaría la versión vieja.
  expect(guardar).toHaveProperty("disabled", true);
  terminar(Response.json({ ...publicado, version: 2 }));
  await vi.waitFor(() => expect(guardar).toHaveProperty("disabled", false));
  fireEvent.click(guardar);
  await screen.findByText("Cambios guardados.");

  expect(leerPeticiones()[1]).toEqual([
    "PUT",
    "/api/panel/productos/7?version=2",
    expect.objectContaining({ nombre: "Sartén grande" }),
  ]);
});

test("marca solo la primera imagen como principal y muestra el contador", () => {
  render(<EditarProducto inicial={publicado} categorias={categorias} />);

  expect(screen.getAllByText("Principal")).toHaveLength(1);
  expect(screen.getByText("2 / 6")).toBeDefined();
  const verEnTienda = screen.getByRole("link", { name: "Ver en tienda" });
  expect(verEnTienda.getAttribute("href")).toBe("/productos/7");
  expect(verEnTienda.getAttribute("target")).toBe("_blank");
  expect(verEnTienda.getAttribute("rel")).toBe("noopener noreferrer");
});

test("al reordenar devuelve el foco a la imagen movida y bloquea la subida al llegar a 6", async () => {
  responder(Response.json({ ...publicado, imagenes: ["b", "a", "c"], version: 2 }));
  render(
    <EditarProducto
      inicial={{ ...publicado, imagenes: ["a", "b", "c"] }}
      categorias={categorias}
    />,
  );

  pulsar("Mover antes la imagen 2");
  await vi.waitFor(() => expect(leerImagenes()).toEqual(["b", "a", "c"]));
  // Al llegar al inicio, el botón "Antes" queda deshabilitado y el foco pasa a "Después" de esa misma imagen.
  expect(document.activeElement).toBe(
    screen.getByRole("button", { name: "Mover después la imagen 1" }),
  );

  cleanup();
  render(
    <EditarProducto
      inicial={{ ...publicado, imagenes: ["a", "b", "c", "d", "e", "f"] }}
      categorias={categorias}
    />,
  );
  expect(screen.getByLabelText("Agregar imagen")).toHaveProperty("disabled", true);
  expect(
    screen.getByText("Llegaste al máximo de 6 imágenes. Quita una para subir otra."),
  ).toBeDefined();
});
