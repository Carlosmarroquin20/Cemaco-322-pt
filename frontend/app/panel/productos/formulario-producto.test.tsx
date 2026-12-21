import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { responder } from "../../api-de-prueba";
import { categorias, publicado } from "../producto-de-prueba";
import { CrearProducto } from "./crear-producto";
import { EditarProducto } from "./editar-producto";

const router = vi.hoisted(() => ({ replace: vi.fn(), refresh: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

const escribir = (etiqueta: string, value: string) =>
  fireEvent.input(screen.getByLabelText(etiqueta), { target: { value } });
const guardar = () => fireEvent.click(screen.getByRole("button", { name: "Guardar" }));

test("crea el producto y lleva a su página", async () => {
  const leerPeticiones = responder(Response.json(publicado, { status: 201 }));
  render(<CrearProducto categorias={categorias} />);

  escribir("Nombre", "Sartén");
  escribir("Descripción", "De 26 cm");
  escribir("Categoría", "ollas");
  escribir("Precio en quetzales", "159.99");
  escribir("Inventario", "12");
  escribir("SKU", "SAR-26");
  guardar();

  await vi.waitFor(() => expect(router.replace).toHaveBeenCalledWith("/panel/productos/7"));
  expect(router.refresh).toHaveBeenCalledOnce();
  // Sigue bloqueado hasta que se abre la página, para no crearlo dos veces.
  expect(screen.getByRole("button", { name: "Guardando..." })).toHaveProperty("disabled", true);
  expect(leerPeticiones()).toEqual([
    [
      "POST",
      "/api/panel/productos",
      {
        nombre: "Sartén",
        descripcion: "De 26 cm",
        categoriaId: "ollas",
        precio: 159.99,
        inventario: 12,
        sku: "SAR-26",
      },
    ],
  ]);
});

test("al editar envía la versión más reciente en cada guardado", async () => {
  const leerPeticiones = responder(
    Response.json({ ...publicado, version: 2 }),
    Response.json({ ...publicado, version: 3 }),
  );
  render(<EditarProducto inicial={publicado} categorias={categorias} />);

  guardar();
  await screen.findByText("Cambios guardados.");
  escribir("Nombre", "Sartén grande");
  expect(screen.queryByText("Cambios guardados.")).toBeNull();
  guardar();
  await screen.findByText("Cambios guardados.");

  expect(leerPeticiones().map(([metodo, ruta]) => [metodo, ruta])).toEqual([
    ["PUT", "/api/panel/productos/7?version=1"],
    ["PUT", "/api/panel/productos/7?version=2"],
  ]);
  expect(router.refresh).toHaveBeenCalledTimes(2);
});

test.each([
  ["Nombre", "   ", "Escribe el nombre."],
  ["Descripción", "", "Escribe la descripción."],
  ["Categoría", "", "Elige la categoría."],
  ["Precio en quetzales", "-5", "El precio debe estar entre Q0.01 y Q999,999.99."],
  ["Precio en quetzales", "1.999", "El precio acepta hasta dos decimales."],
  ["Inventario", "-1", "El inventario debe estar entre 0 y 1,000,000."],
  ["Inventario", "1.5", "El inventario debe ser un número entero."],
  ["SKU", "con espacio", "El SKU solo acepta letras, números y guiones."],
])("al escribir en %s «%s» avisa junto al campo, y deja de avisar al corregirlo", (...caso) => {
  const [etiqueta, malo, error] = caso;
  render(<EditarProducto inicial={publicado} categorias={categorias} />);
  const campo = screen.getByLabelText(etiqueta);
  const bueno = (campo as HTMLInputElement).value;

  escribir(etiqueta, malo);
  expect(campo.getAttribute("aria-describedby")).toBe(screen.getByText(error).id);
  expect(campo.getAttribute("aria-invalid")).toBe("true");

  escribir(etiqueta, bueno);
  expect(screen.queryByText(error)).toBeNull();
  expect(campo.getAttribute("aria-invalid")).toBe("false");
});

const alternarSku = () =>
  fireEvent.click(screen.getByRole("checkbox", { name: "Generar SKU automáticamente" }));

test("al crear puede pedir que el SKU se genere solo", async () => {
  const leerPeticiones = responder(Response.json(publicado, { status: 201 }));
  render(<CrearProducto categorias={categorias} />);
  guardar();
  expect(screen.getByText("Escribe el SKU.")).toBeDefined();

  alternarSku();
  expect(screen.queryByText("Escribe el SKU.")).toBeNull();
  expect(screen.getByLabelText("SKU")).toHaveProperty("disabled", true);
  expect(screen.getByText("Se asignará al guardar.")).toBeDefined();

  escribir("Nombre", "Sartén");
  escribir("Descripción", "De 26 cm");
  escribir("Categoría", "ollas");
  escribir("Precio en quetzales", "159.99");
  escribir("Inventario", "12");
  guardar();

  await vi.waitFor(() => expect(leerPeticiones()[0]?.[2]).toMatchObject({ sku: null }));
});

test("al editar avisa qué SKU se reemplaza, y después muestra el nuevo", async () => {
  const leerPeticiones = responder(Response.json({ ...publicado, sku: "CEM-000001", version: 2 }));
  render(<EditarProducto inicial={publicado} categorias={categorias} />);

  alternarSku();
  expect(screen.getByText("Al guardar, un SKU nuevo reemplazará a SAR-26.")).toBeDefined();
  guardar();

  await screen.findByText("Cambios guardados.");
  expect(leerPeticiones()[0]?.[2]).toMatchObject({ sku: null });
  expect(screen.getByLabelText("SKU")).toMatchObject({ value: "CEM-000001", disabled: false });
  // Si siguiera encendido, cada guardado cambiaría el SKU.
  expect(screen.getByRole("checkbox")).toHaveProperty("checked", false);
});

test("al apagarlo vuelve el SKU que estaba escrito", () => {
  render(<EditarProducto inicial={publicado} categorias={categorias} />);
  escribir("SKU", "OTRO-1");

  alternarSku();
  alternarSku();

  expect(screen.getByLabelText("SKU")).toMatchObject({ value: "OTRO-1", disabled: false });
});

test("avisa si lo escrito no es un número", () => {
  render(<CrearProducto categorias={categorias} />);

  // Al escribir "-", el navegador avisa del cambio pero entrega un texto vacío.
  escribir("Precio en quetzales", "");

  expect(screen.getByText("Escribe el precio con números, por ejemplo 159.99.")).toBeDefined();
});

test("si falta algo lo dice todo junto y no envía nada", () => {
  const leerPeticiones = responder();
  const { container } = render(<CrearProducto categorias={categorias} />);
  guardar();

  expect(screen.getByText("Escribe el nombre.")).toBeDefined();
  expect(screen.getByText("Escribe el SKU.")).toBeDefined();
  expect(container.querySelectorAll('[aria-invalid="true"]')).toHaveLength(6);
  expect(document.activeElement).toBe(screen.getByLabelText("Nombre"));
  expect(leerPeticiones()).toEqual([]);
  // Si no, el navegador mostraría sus avisos, en su idioma, en lugar de estos.
  expect(container.querySelector("form")?.noValidate).toBe(true);
});

test("muestra cada error de la API junto a su campo sin perder lo escrito", async () => {
  responder(
    Response.json(
      { errors: { sku: ["SKU rechazado."], precio: ["Precio rechazado."] } },
      { status: 400 },
    ),
  );
  render(<EditarProducto inicial={publicado} categorias={categorias} />);
  escribir("SKU", "OTRO-1");
  guardar();

  const texto = await screen.findByText("SKU rechazado.");
  const sku = screen.getByLabelText("SKU");
  expect(sku.getAttribute("aria-describedby")).toBe(texto.id);
  expect(sku).toHaveProperty("value", "OTRO-1");
  // El primero de la pantalla, no el primero de la respuesta.
  expect(document.activeElement).toBe(screen.getByLabelText("Precio en quetzales"));
});

test.each([
  [409, { detail: "Otra persona modificó este producto." }, "Otra persona modificó este producto."],
  [401, {}, "Tu sesión terminó"],
  [404, {}, "Ya no existe"],
  [500, {}, "No se pudo guardar"],
])("si la API responde %i explica qué pasó y permite reintentar", async (status, cuerpo, texto) => {
  responder(Response.json(cuerpo, { status }));
  render(<EditarProducto inicial={publicado} categorias={categorias} />);
  guardar();

  expect((await screen.findByRole("alert")).textContent).toContain(texto);
  expect(screen.getByRole("button", { name: "Guardar" })).toHaveProperty("disabled", false);
  expect(router.refresh).not.toHaveBeenCalled();
});

test("mientras guarda no se puede enviar otra vez, aunque se siga escribiendo", async () => {
  const leerPeticiones = responder(Response.json({ ...publicado, version: 2 }));
  render(<EditarProducto inicial={publicado} categorias={categorias} />);

  guardar();
  escribir("Nombre", "Sartén grande");
  fireEvent.click(screen.getByRole("button", { name: "Guardando..." }));

  await screen.findByText("Cambios guardados.");
  expect(leerPeticiones()).toHaveLength(1);
});

test("muestra el precio con dos decimales", () => {
  render(<EditarProducto inicial={publicado} categorias={categorias} />);

  expect(screen.getByLabelText("Precio en quetzales")).toHaveProperty("value", "1159.90");
});

// Con el cursor en el campo, girar la rueda cambiaría el número en vez de mover la página.
test.each(["Precio en quetzales", "Inventario"])("la rueda del ratón no cambia %s", (etiqueta) => {
  render(<EditarProducto inicial={publicado} categorias={categorias} />);
  const campo = screen.getByLabelText(etiqueta);
  campo.focus();

  fireEvent.wheel(campo);

  expect(document.activeElement).not.toBe(campo);
});

// Firefox conserva lo escrito al recargar: se guardarían datos viejos con la versión nueva.
test("al recargar no conserva lo escrito", () => {
  const { container } = render(<EditarProducto inicial={publicado} categorias={categorias} />);

  expect(container.querySelector("form")?.getAttribute("autocomplete")).toBe("off");
});

test("al crear ofrece cancelar hacia la lista de productos", () => {
  render(<CrearProducto categorias={categorias} />);

  expect(screen.getByRole("link", { name: "Cancelar" }).getAttribute("href")).toBe("/panel");
});
