import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import Page from "./page";

vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("no existe");
  },
}));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const abrir = (servicio: string) => Page({ params: Promise.resolve({ servicio }) } as never);

test("muestra el texto de la API, marca la página actual y aclara que es de demostración", async () => {
  vi.stubGlobal("fetch", async () =>
    Response.json({
      id: "garantia",
      titulo: "Garantía",
      resumen: "Qué hacer si falla.",
      secciones: [{ titulo: "Cuánto dura", texto: "El plazo que diga la API." }],
    }),
  );

  render(await abrir("garantia"));

  expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Garantía");
  expect(screen.getByText("El plazo que diga la API.")).toBeDefined();
  expect(screen.getByRole("link", { current: "page" }).textContent).toBe("Garantía");
  expect(screen.getByText(/No son las condiciones oficiales de Cemaco/)).toBeDefined();
});

test("una página que no existe muestra la de no encontrado", async () => {
  vi.stubGlobal("fetch", async () => new Response(null, { status: 404 }));

  await expect(abrir("otra")).rejects.toThrow("no existe");
});
