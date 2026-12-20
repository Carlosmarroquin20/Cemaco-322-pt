import type { Metadata } from "next";
import { CATEGORIAS } from "../../../categorias";
import { formatearPrecio } from "../../../precio";
import { buscarProducto } from "../../consultar-productos";
import { SITIO_CEMACO } from "../../enlaces-de-cemaco";
import { IconoEnlaceExterno } from "../../ilustraciones-inicio";
import { ListaDeProductos } from "../../lista-de-productos";
import { Migas } from "../../migas";
import { SERVICIOS_CEMACO } from "../../servicios-de-cemaco";
import comunes from "../../tienda.module.css";
import { Galeria } from "./galeria";
import estilos from "./page.module.css";

// Los que ayudan a decidir una compra.
const SERVICIOS = SERVICIOS_CEMACO.slice(0, 3);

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
          <h1 className={estilos.nombre}>{nombre}</h1>
          <p className={estilos.precio}>{formatearPrecio(producto.precio)}</p>
          {/* Siempre lo está: la API no entrega los productos con poco inventario. */}
          <p className={estilos.disponible}>
            <span className={estilos.puntoDisponible} aria-hidden="true" />
            Disponible
          </p>

          <div className={estilos.zonaCompra}>
            <button
              type="button"
              disabled
              title="Disponible próximamente"
              aria-describedby="aviso-carreta"
              className={estilos.botonCarreta}
            >
              Agregar a carreta
            </button>
            <p id="aviso-carreta" className={estilos.avisoCarreta}>
              Disponible próximamente
            </p>
          </div>

          <ul className={estilos.servicios} aria-label="Información de servicios en cemaco.com">
            {SERVICIOS.map(({ titulo, descripcion, destino, icono: Icono }) => (
              <li key={titulo}>
                <a href={new URL(destino, SITIO_CEMACO).href} className={estilos.servicio}>
                  <span className={estilos.iconoServicio}>
                    <Icono />
                  </span>
                  <span className={estilos.cuerpoServicio}>
                    <span className={estilos.cabeceraServicio}>
                      <span className={estilos.tituloServicio}>{titulo}</span>
                      <span className={estilos.enlaceCemaco}>
                        cemaco.com
                        <IconoEnlaceExterno />
                      </span>
                    </span>
                    <span className={estilos.descripcionServicio}>{descripcion}</span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <section aria-labelledby="titulo-descripcion" className={estilos.bandaDetalles}>
        <h2 id="titulo-descripcion" className={estilos.tituloBanda}>
          Especificaciones
        </h2>
        <div className={estilos.tarjetaDetalles}>
          <h3 className={estilos.cabeceraDetalles}>Detalles del producto</h3>
          <div className={estilos.filaDetalle}>
            <p className={estilos.etiquetaDetalle}>Descripción</p>
            <p className={estilos.descripcion}>{producto.descripcion}</p>
          </div>
          <div className={estilos.filaDetalle}>
            <p className={estilos.etiquetaDetalle}>Categoría</p>
            <p className={estilos.valorDetalle}>{CATEGORIAS[categoria]}</p>
          </div>
        </div>
      </section>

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
