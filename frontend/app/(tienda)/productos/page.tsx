import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CATEGORIAS, esCategoria } from "../../categorias";
import { Paginacion } from "../../paginacion";
import { listarProductos } from "../consultar-productos";
import { FiltroDeCategorias } from "../filtro-de-categorias";
import { ListaDeProductos } from "../lista-de-productos";
import comunes from "../tienda.module.css";
import estilos from "./page.module.css";

export const metadata: Metadata = { title: "Productos | Cemaco 322 PT" };

export default async function Page({ searchParams }: PageProps<"/productos">) {
  const { pagina = "1", categoria } = await searchParams;
  const elegida = categoria === undefined ? undefined : String(categoria);
  if (elegida !== undefined && !esCategoria(elegida)) notFound();

  const { elementos, numero, paginas } = await listarProductos(String(pagina), elegida);
  if (numero > 1 && elementos.length === 0) notFound();

  return (
    <main className={`${comunes.pagina} ${estilos.catalogo}`}>
      <nav aria-label="Ruta de navegación" className={estilos.migas}>
        <Link href="/">Inicio</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">Productos</span>
      </nav>

      <header className={estilos.cabecera}>
        <h1>{elegida ? CATEGORIAS[elegida] : "Productos"}</h1>
        <p className={estilos.subtitulo}>Artículos de cocina y mesa disponibles en esta tienda.</p>
      </header>

      <FiltroDeCategorias elegida={elegida} />

      {elementos.length === 0 ? (
        <section className={estilos.vacio}>
          <p className={estilos.textoVacio}>
            Por ahora no hay productos disponibles{elegida && " en esta categoría"}. Vuelve pronto.
          </p>
          <Link href="/" className={estilos.volverInicio}>
            Volver al inicio
          </Link>
        </section>
      ) : (
        <ListaDeProductos productos={elementos} />
      )}
      <Paginacion numero={numero} paginas={paginas} consulta={elegida && { categoria: elegida }} />
    </main>
  );
}
