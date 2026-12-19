import { notFound } from "next/navigation";
import type { Pagina } from "../paginacion";

export type ProductoDeTienda = { id: string; nombre: string; precio: number; imagen: string };

/** No envía cookies: la tienda es igual para todos, también para quien tiene sesión en el panel. */
export async function listarProductos(pagina: string): Promise<Pagina<ProductoDeTienda>> {
  const respuesta = await fetch(
    `${process.env.API_URL}/api/productos?pagina=${encodeURIComponent(pagina)}`,
    // Sin esto, Next.js intentaría llamar a la API al compilar, cuando todavía no existe.
    { cache: "no-store" },
  );

  // Una dirección mal escrita, por ejemplo ?pagina=abc.
  if (respuesta.status === 400) notFound();
  if (!respuesta.ok) throw new Error(`La API respondió ${respuesta.status} al listar productos.`);

  return respuesta.json();
}
