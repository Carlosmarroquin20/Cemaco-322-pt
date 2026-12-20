import type { Categoria } from "../categorias";
import type { Producto } from "./producto";

export const categorias: Categoria[] = [
  { id: "ollas", nombre: "Ollas y sartenes" },
  { id: "mesa", nombre: "Mesa y vajilla" },
];

export const publicado: Producto = {
  id: "7",
  nombre: "Sartén",
  descripcion: "De 26 cm",
  precio: 1159.9,
  sku: "SAR-26",
  inventario: 6,
  inventarioBajo: false,
  categoriaId: "ollas",
  imagenes: ["a", "b"],
  visibleEnTienda: true,
  version: 1,
};
