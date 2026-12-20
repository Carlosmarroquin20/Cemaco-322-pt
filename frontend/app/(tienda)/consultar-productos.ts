import { notFound } from "next/navigation";
import { cache } from "react";
import type { Categoria } from "../categorias";
import type { Pagina } from "../paginacion";

export type ProductoDeTienda = { id: string; nombre: string; precio: number; imagen: string };

export type DetalleDeTienda = {
  id: string;
  nombre: string;
  descripcion: string;
  precio: number;
  categoria: Categoria;
  imagenes: string[];
  similares: ProductoDeTienda[];
};

/** No envía cookies: la tienda es igual para todos, también para quien tiene sesión en el panel. */
const consultar = (ruta: string) =>
  // Sin no-store, Next.js intentaría llamar a la API al compilar, cuando todavía no existe.
  fetch(`${process.env.API_URL}/api${ruta}`, { cache: "no-store" });

export async function listarProductos(
  pagina: string,
  filtros: { buscar?: string; categoria?: string } = {},
): Promise<Pagina<ProductoDeTienda>> {
  const consulta = new URLSearchParams({ pagina, ...filtros });
  const respuesta = await consultar(`/productos?${consulta}`);

  // Una dirección mal escrita, por ejemplo ?pagina=abc.
  if (respuesta.status === 400) notFound();
  if (!respuesta.ok) throw new Error(`La API respondió ${respuesta.status} al listar productos.`);

  return respuesta.json();
}

export async function listarCategorias(): Promise<Categoria[]> {
  const respuesta = await consultar("/categorias");
  if (!respuesta.ok) throw new Error(`La API respondió ${respuesta.status} al listar categorías.`);

  return respuesta.json();
}

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

/** Con cache, el título de la pestaña y la página comparten una sola consulta. */
export const buscarProducto = cache(async (id: string): Promise<DetalleDeTienda> => {
  // Otro texto formaría una dirección distinta de la API.
  if (!UUID.test(id)) notFound();
  const respuesta = await consultar(`/productos/${id}`);

  if (respuesta.status === 404) notFound();
  if (!respuesta.ok) throw new Error(`La API respondió ${respuesta.status} al buscar un producto.`);

  return respuesta.json();
});
