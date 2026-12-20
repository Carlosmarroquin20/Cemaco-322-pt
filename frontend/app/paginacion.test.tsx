import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { Paginacion } from "./paginacion";

afterEach(cleanup);

const leerEnlaces = () =>
  screen.queryAllByRole("link").map((enlace) => [enlace.textContent, enlace.getAttribute("href")]);

test.each([
  [1, [["Siguiente", "?pagina=2"]]],
  [
    2,
    [
      ["Anterior", "?pagina=1"],
      ["Siguiente", "?pagina=3"],
    ],
  ],
  [3, [["Anterior", "?pagina=2"]]],
])("desde la página %i solo lleva a páginas que existen", (numero, enlaces) => {
  render(<Paginacion numero={numero} paginas={3} />);

  expect(leerEnlaces()).toEqual(enlaces);
});

test("al cambiar de página conserva el filtro", () => {
  render(<Paginacion numero={1} paginas={2} consulta={{ categoria: "Utensilios" }} />);

  expect(leerEnlaces()).toEqual([["Siguiente", "?categoria=Utensilios&pagina=2"]]);
});

test("no aparece si todo cabe en una página", () => {
  const { container } = render(<Paginacion numero={1} paginas={1} />);

  expect(container.childElementCount).toBe(0);
});
