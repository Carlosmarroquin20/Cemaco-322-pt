import { notFound } from "next/navigation";
import type { Categoria } from "../categorias";
import type { Pagina } from "../paginacion";

export type ProductoDeTienda = { id: string; nombre: string; precio: number; imagen: string };

/** No envía cookies: la tienda es igual para todos, también para quien tiene sesión en el panel. */
const consultar = (ruta: string) =>
  // Sin no-store, Next.js intentaría llamar a la API al compilar, cuando todavía no existe.
  fetch(`${process.env.API_URL}/api/productos${ruta}`, { cache: "no-store" });

export async function listarProductos(
  pagina: string,
  categoria?: Categoria,
): Promise<Pagina<ProductoDeTienda>> {
  const consulta = new URLSearchParams({ pagina, ...(categoria && { categoria }) });
  const respuesta = await consultar(`?${consulta}`);

  // Una dirección mal escrita, por ejemplo ?pagina=abc.
  if (respuesta.status === 400) notFound();
  if (!respuesta.ok) throw new Error(`La API respondió ${respuesta.status} al listar productos.`);

  return respuesta.json();
}
