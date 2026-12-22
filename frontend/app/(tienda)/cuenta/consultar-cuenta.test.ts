import { expect, test, vi } from "vitest";
import { conDestino, leerDestino } from "./consultar-cuenta";

vi.mock("next/headers", () => ({ cookies: vi.fn() }));

test.each(["/pago", "/cuenta/reclamos/nuevo", "/cuenta"] as const)(
  "después de entrar se sigue a %s",
  (destino) => {
    const { searchParams } = new URL(conDestino("/cuenta/entrar", destino), "http://tienda.test");

    expect(leerDestino(searchParams.get("continuar"))).toBe(destino);
  },
);

test.each(["https://otro.test", "//otro.test", "/panel", "constructor", undefined, ["pago"]])(
  "no lleva a un destino inventado: %s",
  (continuar) => expect(leerDestino(continuar)).toBe("/cuenta"),
);
