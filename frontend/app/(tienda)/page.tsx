import Link from "next/link";
import { ListaDeProductos } from "./lista-de-productos";
import { listarProductos } from "./listar-productos";
import estilos from "./page.module.css";
import comunes from "./tienda.module.css";

const CANTIDAD_DE_MUESTRA = 5;

export default async function Page() {
  const { elementos } = await listarProductos("1");

  return (
    <main className={comunes.pagina}>
      <section className={estilos.portada}>
        <h1>Todo para tu cocina y tu mesa</h1>
        <p>Encuentra lo que necesitas para cocinar, servir y compartir.</p>
      </section>
      <Link href="/productos" className={estilos.acceso}>
        Ver los productos de cocina
      </Link>
      {elementos.length > 0 && (
        <section>
          <h2>Algunos de nuestros productos</h2>
          <ListaDeProductos productos={elementos.slice(0, CANTIDAD_DE_MUESTRA)} />
        </section>
      )}
    </main>
  );
}
