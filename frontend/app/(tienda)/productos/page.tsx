import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Paginacion } from "../../paginacion";
import { listarCategorias, listarProductos } from "../consultar-productos";
import { FiltroDeCategorias } from "../filtro-de-categorias";
import { ListaDeProductos } from "../lista-de-productos";
import { Migas } from "../migas";
import comunes from "../tienda.module.css";
import estilos from "./page.module.css";

export const metadata: Metadata = { title: "Productos | Cemaco 322 PT" };

export default async function Page({ searchParams }: PageProps<"/productos">) {
  const { pagina = "1", categoria, buscar } = await searchParams;
  const texto = String(buscar ?? "").trim();
  const categorias = await listarCategorias();
  const elegida = categorias.find(({ id }) => id === categoria);
  if (categoria !== undefined && !elegida) notFound();

  const filtros = {
    ...(texto && { buscar: texto }),
    ...(elegida && { categoria: elegida.id }),
  };
  const { elementos, numero, total, paginas } = await listarProductos(String(pagina), filtros);
  if (numero > 1 && elementos.length === 0) notFound();

  return (
    <main className={`${comunes.pagina} ${estilos.catalogo}`}>
      <Migas pasos={[{ texto: "Inicio", destino: "/" }]} actual="Productos" />

      <header className={estilos.cabecera}>
        <h1>{texto ? `Resultados de «${texto}»` : (elegida?.nombre ?? "Productos")}</h1>
        <p className={estilos.subtitulo}>
          {texto
            ? `${total} ${total === 1 ? "producto" : "productos"}${elegida ? ` en ${elegida.nombre}` : ""}`
            : elegida
              ? `${total} ${total === 1 ? "producto disponible" : "productos disponibles"} en ${elegida.nombre}`
              : total > 0
                ? `${total} ${total === 1 ? "producto disponible" : "productos disponibles"} de cocina y mesa.`
                : "Artículos de cocina y mesa disponibles en esta tienda."}
        </p>
      </header>

      <FiltroDeCategorias categorias={categorias} elegida={elegida} buscar={texto} />

      {elementos.length === 0 ? (
        <section className={estilos.vacio}>
          <p className={estilos.textoVacio}>
            {texto
              ? `No encontramos productos${elegida ? " en esta categoría" : ""}. Prueba con otra palabra.`
              : `Por ahora no hay productos disponibles${elegida ? " en esta categoría" : ""}. Vuelve pronto.`}
          </p>
          <Link href={texto || elegida ? "/productos" : "/"} className={estilos.volverInicio}>
            {texto || elegida ? "Ver todos los productos" : "Volver al inicio"}
          </Link>
        </section>
      ) : (
        <ListaDeProductos productos={elementos} />
      )}
      <Paginacion numero={numero} paginas={paginas} consulta={filtros} />
    </main>
  );
}
