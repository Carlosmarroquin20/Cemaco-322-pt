import type { Metadata } from "next";
import { CATEGORIAS } from "../../../categorias";
import { formatearPrecio } from "../../../precio";
import { buscarProducto } from "../../consultar-productos";
import { ListaDeProductos } from "../../lista-de-productos";
import { Migas } from "../../migas";
import comunes from "../../tienda.module.css";
import { Galeria } from "./galeria";
import estilos from "./page.module.css";

type Props = PageProps<"/productos/[id]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { nombre } = await buscarProducto((await params).id);
  return { title: `${nombre} | Cemaco 322 PT` };
}

export default async function Page({ params }: Props) {
  const producto = await buscarProducto((await params).id);
  const { id, nombre, categoria, similares } = producto;

  return (
    <main className={comunes.pagina}>
      <Migas
        pasos={[
          { texto: "Inicio", destino: "/" },
          { texto: "Productos", destino: "/productos" },
          { texto: CATEGORIAS[categoria], destino: `/productos?categoria=${categoria}` },
        ]}
        actual={nombre}
      />

      <div className={estilos.producto}>
        {/* Con key, pasar a un producto similar empieza en su primera foto. */}
        <Galeria key={id} producto={id} nombre={nombre} imagenes={producto.imagenes} />
        <div className={estilos.datos}>
          <h1>{nombre}</h1>
          <p className={estilos.precio}>{formatearPrecio(producto.precio)}</p>
          {/* Siempre lo está: la API no entrega los productos con poco inventario. */}
          <p className={estilos.disponible}>Disponible</p>
          <h2>Descripción</h2>
          <p className={estilos.descripcion}>{producto.descripcion}</p>
        </div>
      </div>

      {similares.length > 0 && (
        <section aria-labelledby="titulo-similares" className={estilos.similares}>
          <h2 id="titulo-similares" className={estilos.titulo}>
            Productos similares
          </h2>
          <ListaDeProductos productos={similares} />
        </section>
      )}
    </main>
  );
}
