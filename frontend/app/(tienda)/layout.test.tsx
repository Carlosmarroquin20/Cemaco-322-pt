import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { agregarAlCarrito } from "./carrito";
import TiendaLayout from "./layout";

vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => "/",
  useRouter: () => ({ push: vi.fn() }),
}));

beforeEach(() => {
  render(
    <TiendaLayout>
      <main>Productos</main>
    </TiendaLayout>,
  );
});

afterEach(cleanup);

// Con hidden, incluye los de un menú cerrado.
const leerEnlaces = (zona: HTMLElement) =>
  within(zona)
    .getAllByRole("link", { hidden: true })
    .map((enlace) => enlace.getAttribute("href"));

test("el logo, los productos y los servicios propios se quedan en esta tienda; lo demás lleva a cemaco.com", () => {
  const navegacion = screen.getByRole("navigation");
  const [productos, cocina, ...enlaces] = leerEnlaces(navegacion);

  expect(screen.getByRole("link", { name: "CEMACO" }).getAttribute("href")).toBe("/");
  expect(productos).toBe("/productos");
  expect(cocina).toBe("/productos");
  expect(
    within(navegacion).getByRole("link", { name: "Cocina y mesa", hidden: true }),
  ).toBeDefined();
  expect(enlaces).toEqual(
    expect.arrayContaining([
      "/servicios/envios",
      "/servicios/garantia",
      "/servicios/devoluciones",
      "/servicios/tiendas",
    ]),
  );
  expect(
    enlaces.every((enlace) =>
      /^(\/servicios\/|https:\/\/(www|empresas)\.cemaco\.com\/)/.test(enlace ?? ""),
    ),
  ).toBe(true);
});

// Que se abra y se cierre lo hace el navegador: se comprueba a mano.
test.each([
  ["Departamentos", "Muebles", "https://www.cemaco.com/c-muebles"],
  ["Servicios", "Instalaciones", "https://www.cemaco.com/instalaciones"],
])("el botón «%s» controla su propio menú", (titulo, texto, destino) => {
  const boton = screen.getByRole("button", { name: titulo });
  const panel = document.getElementById(boton.getAttribute("popovertarget") ?? "") as HTMLElement;

  expect(within(panel).getByRole("link", { name: texto, hidden: true }).getAttribute("href")).toBe(
    destino,
  );
});

test("sin sesión, el header lleva a iniciarla", () => {
  expect(screen.getByRole("link", { name: "Iniciar sesión" }).getAttribute("href")).toBe(
    "/cuenta/entrar",
  );
});

test("el carrito del header lleva a su página y cuenta lo que hay", () => {
  const carrito = () => screen.getByRole("link", { name: /^Carrito/ });
  expect(carrito().getAttribute("href")).toBe("/carrito");
  expect(carrito().getAttribute("aria-label")).toBe("Carrito");

  act(() => {
    agregarAlCarrito("olla", 2);
    agregarAlCarrito("vaso", 1);
  });

  expect(carrito().getAttribute("aria-label")).toBe("Carrito, 3 en total");
  expect(carrito().textContent).toBe("3Carrito");

  // Al pulsar Carrito en el header se abre la barra lateral Mi Carreta (con enlace a /carrito).
  fireEvent.click(carrito());
  expect(screen.getByRole("dialog", { name: "Mi Carreta" })).toBeDefined();
  fireEvent.keyDown(window, { key: "Escape" });
  expect(screen.queryByRole("dialog")).toBeNull();
  localStorage.clear();
});

test("el footer aclara que no es el sitio oficial y no pide datos", () => {
  const pie = screen.getByRole("contentinfo");

  expect(pie.textContent).toContain("Este no es el sitio oficial de Cemaco");
  expect(within(pie).queryByRole("textbox")).toBeNull();
  expect(within(pie).getByRole("link", { name: "Instagram" }).getAttribute("href")).toBe(
    "https://www.instagram.com/cemacoguate/",
  );
  expect(leerEnlaces(pie)).toEqual(
    expect.arrayContaining([
      "/servicios/garantia",
      "https://www.cemaco.com/metodos-de-pago",
      "https://empresas.cemaco.com/",
      "mailto:tusamigos@cemaco.com",
      "tel:+50224999990",
    ]),
  );
});

test("con el teclado se puede saltar el menú", () => {
  const [saltar] = screen.getAllByRole("link");
  const destino = saltar?.getAttribute("href")?.slice(1) ?? "";

  expect(saltar?.textContent).toBe("Saltar al contenido");
  expect(document.getElementById(destino)?.textContent).toBe("Productos");
});
