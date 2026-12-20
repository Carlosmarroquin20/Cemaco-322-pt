import { expect, test } from "vitest";
import { revisar } from "./revisar";

// Los mismos límites que prueba la API: si aquí fueran más estrictos, no se podría guardar algo válido.
test.each([
  ["nombre", "a".repeat(150), "a".repeat(151)],
  ["descripcion", "a".repeat(2000), "a".repeat(2001)],
  ["categoria", "Utensilios", ""],
  ["precio", "0.01", "0"],
  ["precio", "999999.99", "1000000"],
  ["precio", "159.99", "159.999"],
  ["precio", "1.10", ""],
  ["inventario", "0", "-1"],
  ["inventario", "1000000", "1000001"],
  ["inventario", "12", "12.5"],
  ["inventario", "7", ""],
  ["sku", "a".repeat(30), "a".repeat(31)],
  ["sku", "Sar-26", "SAR 26"],
])("%s acepta «%s» y rechaza «%s»", (campo, bueno, malo) => {
  expect(revisar({ [campo]: bueno })).toEqual({});
  expect(revisar({ [campo]: malo })).toHaveProperty(campo);
});
