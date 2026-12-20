import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { Buscador } from "./buscador";

vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams({ buscar: "sartén" }),
}));

afterEach(cleanup);

test("envía la búsqueda a la página de productos y muestra la actual", () => {
  render(<Buscador />);

  const campo = screen.getByRole("searchbox", { name: "Buscar productos" });
  const formulario = campo.closest("form");
  expect(formulario?.getAttribute("action")).toBe("/productos");
  expect(formulario?.method).toBe("get");
  expect(campo).toMatchObject({ name: "buscar", value: "sartén", maxLength: 100 });
});
