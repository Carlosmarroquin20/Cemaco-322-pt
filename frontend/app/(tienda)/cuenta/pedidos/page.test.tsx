import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import Page from "./page";

const leerPedidos = vi.hoisted(() => vi.fn());
vi.mock("../consultar-cuenta", () => ({ leerPedidos }));

afterEach(cleanup);

const abrir = async (pagina: object) => {
  leerPedidos.mockResolvedValue({ elementos: [], numero: 1, total: 0, paginas: 0, ...pagina });
  render(await Page({ searchParams: Promise.resolve({}) } as never));
};

test("muestra cada pedido con su estado y un enlace para seguirlo", async () => {
  await abrir({
    elementos: [
      {
        id: "7",
        numero: 1042,
        creadoEn: "2026-12-21T18:00:00Z",
        tienda: "Cemaco Pradera",
        total: 100,
        estado: "ListoParaRecoger",
      },
    ],
    total: 1,
    paginas: 1,
  });

  expect(screen.getByRole("link", { name: "Pedido 1042" }).getAttribute("href")).toBe(
    "/cuenta/pedidos/7",
  );
  expect(screen.getByText("Listo para recoger")).toBeDefined();
});

test("sin compras lo dice y lleva a los productos", async () => {
  await abrir({});

  expect(screen.getByText("Todavía no has comprado.")).toBeDefined();
  expect(screen.getByRole("link", { name: "Ver productos" })).toBeDefined();
});
