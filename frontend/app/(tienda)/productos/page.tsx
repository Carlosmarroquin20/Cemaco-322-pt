import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Paginacion } from "../../paginacion";
import { ListaDeProductos } from "../lista-de-productos";
import { listarProductos } from "../listar-productos";
import comunes from "../tienda.module.css";

export const metadata: Metadata = { title: "Productos | Cemaco 322 PT" };

export default async function Page({ searchParams }: PageProps<"/productos">) {
  const { pagina = "1" } = await searchParams;
  const { elementos, numero, paginas } = await listarProductos(String(pagina));
  if (numero > 1 && elementos.length === 0) notFound();

  return (
    <main className={comunes.pagina}>
      <h1>Productos</h1>
      {elementos.length === 0 ? (
        <p>Por ahora no hay productos disponibles. Vuelve pronto.</p>
      ) : (
        <ListaDeProductos productos={elementos} />
      )}
      <Paginacion numero={numero} paginas={paginas} />
    </main>
  );
}
