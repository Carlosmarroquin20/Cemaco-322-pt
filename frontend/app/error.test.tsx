import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import ErrorDePagina from "./error";

afterEach(cleanup);

test("permite volver a cargar la página que falló", () => {
  const retry = vi.fn();
  render(<ErrorDePagina retry={retry} />);

  fireEvent.click(screen.getByRole("button", { name: "Intentar de nuevo" }));

  expect(retry).toHaveBeenCalledOnce();
});
