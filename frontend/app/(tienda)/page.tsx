import Link from "next/link";
import { CarruselPortada } from "./carrusel-portada";
import { listarProductos } from "./consultar-productos";
import { SITIO_CEMACO } from "./enlaces-de-cemaco";
import {
  IconoAutoservicio,
  IconoAyuda,
  IconoEnlaceExterno,
  IconoEscudo,
  IconoFlechaDerecha,
  IconoTarjetaPago,
} from "./ilustraciones-inicio";
import { ListaDeProductos } from "./lista-de-productos";
import estilos from "./page.module.css";
import comunes from "./tienda.module.css";

const CANTIDAD_DE_MUESTRA = 5;

const ACCESOS_CEMACO = [
  { titulo: "Juguetón", destino: "/jugueton", imagen: "/inicio/cat-jugueton.webp" },
  { titulo: "Bebé Juguetón", destino: "/bebe-jugueton", imagen: "/inicio/cat-bebe.webp" },
  { titulo: "Lo más nuevo", destino: "/novedades", imagen: "/inicio/cat-novedades.webp" },
  { titulo: "Guía de regalos", destino: "/guiasderegalo", imagen: "/inicio/cat-regalos.webp" },
  {
    titulo: "Bodas y registros",
    destino: "/registro-de-regalos",
    imagen: "/inicio/cat-bodas.webp",
  },
  { titulo: "Tiendas", destino: "/tiendas", imagen: "/inicio/cat-tiendas.webp" },
];

const SERVICIOS_CEMACO = [
  {
    titulo: "Retirar en tienda",
    descripcion: "Consulta el servicio de autoservicio en cemaco.com.",
    destino: "/autoservicio",
    icono: IconoAutoservicio,
  },
  {
    titulo: "Métodos de pago",
    descripcion: "Revisa los medios aceptados en cemaco.com.",
    destino: "/metodos-de-pago",
    icono: IconoTarjetaPago,
  },
  {
    titulo: "Garantía total",
    descripcion: "Conoce las condiciones de respaldo en cemaco.com.",
    destino: "/garantia-total",
    icono: IconoEscudo,
  },
  {
    titulo: "Preguntas frecuentes",
    descripcion: "Resuelve tus dudas de compra en cemaco.com.",
    destino: "/preguntas-frecuentes",
    icono: IconoAyuda,
  },
];

export default async function Page() {
  const { elementos } = await listarProductos("1");

  return (
    <main className={`${comunes.pagina} ${estilos.inicio}`}>
      <CarruselPortada />

      <section aria-labelledby="titulo-secciones" className={estilos.bloque}>
        <div className={estilos.cabeceraBloque}>
          <div>
            <h2 id="titulo-secciones">Otras secciones en cemaco.com</h2>
            <p className={estilos.subtituloBloque}>
              Estos accesos salen al sitio oficial de Cemaco.
            </p>
          </div>
        </div>
        <div className={estilos.accesos}>
          {ACCESOS_CEMACO.map(({ titulo, destino, imagen }) => (
            <a
              key={titulo}
              href={new URL(destino, SITIO_CEMACO).href}
              className={estilos.tarjetaAcceso}
            >
              {/* biome-ignore lint/performance/noImgElement: next/image inyecta estilos en línea que bloquea la CSP. */}
              <img
                src={imagen}
                alt=""
                width={320}
                height={340}
                loading="lazy"
                className={estilos.imagenAcceso}
              />
              <span className={estilos.pieAcceso}>
                <span className={estilos.tituloAcceso}>{titulo}</span>
                <span className={estilos.marcaExterna}>
                  cemaco.com
                  <IconoEnlaceExterno />
                </span>
              </span>
            </a>
          ))}
        </div>
      </section>

      <section aria-labelledby="titulo-cocina" className={estilos.destacadoCocina}>
        <div className={estilos.textoCocina}>
          <p className={estilos.insigniaActiva}>Sección disponible en esta tienda</p>
          <h2 id="titulo-cocina">Cocina y mesa</h2>
          <p className={estilos.descripcionCocina}>
            Revisa el catálogo habilitado con ollas, sartenes y artículos para preparar y servir en
            casa.
          </p>
          <Link href="/productos" className={estilos.botonCocina}>
            <span>Ver los productos de cocina</span>
            <IconoFlechaDerecha className={estilos.iconoFlecha} />
          </Link>
        </div>
        <div className={estilos.marcoFotoCocina}>
          {/* biome-ignore lint/performance/noImgElement: next/image inyecta estilos en línea que bloquea la CSP. */}
          <img
            src="/inicio/destacado-cocina.webp"
            alt="Ollas, sartén antiadherente, vajilla blanca y utensilios de cocina"
            width={640}
            height={360}
            loading="lazy"
            className={estilos.fotoCocina}
          />
        </div>
      </section>

      <section aria-label="Aplicación móvil en cemaco.com">
        <a href={new URL("/", SITIO_CEMACO).href} className={estilos.bannerApp}>
          {/* biome-ignore lint/performance/noImgElement: next/image inyecta estilos en línea que bloquea la CSP. */}
          <img
            src="/inicio/banner-app-cemaco.webp"
            alt="Descarga nuestra app CEMACO. Ver más en cemaco.com"
            width={1518}
            height={198}
            loading="lazy"
            className={estilos.imagenBannerApp}
          />
          <span className={estilos.bannerAppMovil}>
            <span className={estilos.textoBannerApp}>
              <span className={estilos.etiquetaApp}>Descarga nuestra app</span>
              <span className={estilos.logoApp}>CEMACO</span>
              <span className={estilos.notaApp}>Disponible en cemaco.com</span>
            </span>
            <span className={estilos.botonAppMovil}>Ver más</span>
          </span>
        </a>
      </section>

      {elementos.length > 0 && (
        <section aria-labelledby="titulo-muestra" className={estilos.bloque}>
          <div className={estilos.cabeceraBloque}>
            <h2 id="titulo-muestra">Algunos de nuestros productos</h2>
            <Link href="/productos" className={estilos.enlaceVerTodo}>
              <span>Ver todos</span>
              <IconoFlechaDerecha className={estilos.iconoFlechaChica} />
            </Link>
          </div>
          <ListaDeProductos productos={elementos.slice(0, CANTIDAD_DE_MUESTRA)} />
        </section>
      )}

      <section aria-labelledby="titulo-servicios" className={estilos.servicios}>
        <h2 id="titulo-servicios" className={estilos.tituloServicios}>
          Información y servicios en cemaco.com
        </h2>
        <div className={estilos.cuadriculaServicios}>
          {SERVICIOS_CEMACO.map(({ titulo, descripcion, destino, icono: Icono }) => (
            <a
              key={titulo}
              href={new URL(destino, SITIO_CEMACO).href}
              className={estilos.tarjetaServicio}
            >
              <span className={estilos.iconoServicio}>
                <Icono />
              </span>
              <span className={estilos.cuerpoServicio}>
                <span className={estilos.tituloServicio}>
                  {titulo}
                  <IconoEnlaceExterno className={estilos.iconoExternoServicio} />
                </span>
                <span className={estilos.descripcionServicio}>{descripcion}</span>
              </span>
            </a>
          ))}
        </div>
      </section>
    </main>
  );
}
