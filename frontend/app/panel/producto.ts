import type { Categoria } from "../categorias";

export type Producto = {
  id: string;
  nombre: string;
  descripcion: string;
  precio: number;
  sku: string;
  inventario: number;
  inventarioBajo: boolean;
  categoria: Categoria;
  imagenes: string[];
  visibleEnTienda: boolean;
  version: number;
};

export type ResumenDeProductos = {
  total: number;
  publicados: number;
  stockBajo: number;
  sinImagen: number;
};

export function describirPublicacion({ visibleEnTienda, inventarioBajo, imagenes }: Producto) {
  if (visibleEnTienda) return "Publicado";
  const motivos = [inventarioBajo && "stock bajo", imagenes.length === 0 && "sin imagen"];
  return `No publicado: ${motivos.filter(Boolean).join(" y ")}`;
}
