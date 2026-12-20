"use client";

import Link from "next/link";
import { useState } from "react";
import estilos from "./carrusel-portada.module.css";
import { IconoChevron } from "./ilustraciones-inicio";

type Diapositiva = {
  id: string;
  imagen: string;
  imagenMovil: string;
  alt: string;
  tituloInicio: string;
  tituloAcento: string;
  subtitulo: string;
  textoBoton: string;
  destino: string;
  externo: boolean;
};

const DIAPOSITIVAS: [Diapositiva, ...Diapositiva[]] = [
  {
    id: "cocina",
    imagen: "/inicio/banner-cocina.webp",
    imagenMovil: "/inicio/banner-cocina-movil.webp",
    alt: "Todo para tu cocina y mesa. Ollas, sartenes y utensilios para cada día. Ver productos",
    tituloInicio: "Todo para tu",
    tituloAcento: "cocina y mesa",
    subtitulo: "Ollas, sartenes y utensilios para cada día.",
    textoBoton: "Ver productos",
    destino: "/productos",
    externo: false,
  },
  {
    id: "navidad",
    imagen: "/inicio/banner-navidad.webp",
    imagenMovil: "/inicio/banner-navidad-movil.webp",
    alt: "Todo bajo un techo, para tu Navidad. Ver más en cemaco.com",
    tituloInicio: "Todo bajo un techo,",
    tituloAcento: "para tu Navidad",
    subtitulo: "Descubre ideas de temporada en cemaco.com.",
    textoBoton: "Ver más en cemaco.com",
    destino: "https://www.cemaco.com/guiasderegalo",
    externo: true,
  },
  {
    id: "garantia",
    imagen: "/inicio/banner-garantia.webp",
    imagenMovil: "/inicio/banner-garantia-movil.webp",
    alt: "Extiende la garantía del fabricante. Ver más en cemaco.com",
    tituloInicio: "Extiende la",
    tituloAcento: "garantía del fabricante",
    subtitulo: "Conoce las condiciones y beneficios en cemaco.com.",
    textoBoton: "Ver más en cemaco.com",
    destino: "https://www.cemaco.com/garantia-total",
    externo: true,
  },
  {
    id: "convivios",
    imagen: "/inicio/banner-convivios.webp",
    imagenMovil: "/inicio/banner-convivios-movil.webp",
    alt: "Para tus convivios. Ver más en cemaco.com",
    tituloInicio: "Para tus",
    tituloAcento: "convivios",
    subtitulo: "Explora las novedades disponibles en cemaco.com.",
    textoBoton: "Ver más en cemaco.com",
    destino: "https://www.cemaco.com/novedades",
    externo: true,
  },
];

/** Carrusel manual de 4 banners con diseño adaptado a escritorio y celular (sin cambio automático). */
export function CarruselPortada() {
  const [indice, setIndice] = useState(0);
  const actual = DIAPOSITIVAS[indice] ?? DIAPOSITIVAS[0];

  const irAnterior = () =>
    setIndice((valor) => (valor === 0 ? DIAPOSITIVAS.length - 1 : valor - 1));
  const irSiguiente = () =>
    setIndice((valor) => (valor === DIAPOSITIVAS.length - 1 ? 0 : valor + 1));

  const contenido = (
    <>
      {/* biome-ignore lint/performance/noImgElement: next/image inyecta estilos en línea que bloquea la CSP. */}
      <img
        src={actual.imagen}
        alt={actual.alt}
        width={1518}
        height={385}
        className={estilos.imagenEscritorio}
      />
      <span className={estilos.vistaMovil}>
        {/* biome-ignore lint/performance/noImgElement: next/image inyecta estilos en línea que bloquea la CSP. */}
        <img
          src={actual.imagenMovil}
          alt=""
          width={640}
          height={300}
          className={estilos.imagenMovil}
        />
        <span className={estilos.textoMovil}>
          <span className={estilos.tituloMovil}>
            {actual.tituloInicio} <strong>{actual.tituloAcento}</strong>
          </span>
          <span className={estilos.subtituloMovil}>{actual.subtitulo}</span>
          <span className={estilos.botonMovil}>{actual.textoBoton}</span>
        </span>
      </span>
    </>
  );

  return (
    <section
      className={estilos.carrusel}
      aria-roledescription="carrusel"
      aria-label="Banners principales de inicio"
    >
      <h1 className={estilos.soloLectores}>Todo para tu cocina y mesa</h1>

      <div className={estilos.marco}>
        <button
          type="button"
          onClick={irAnterior}
          aria-label="Diapositiva anterior"
          className={estilos.flechaIzquierda}
        >
          <IconoChevron direccion="izquierda" />
        </button>

        {actual.externo ? (
          <a href={actual.destino} className={estilos.enlaceBanner}>
            {contenido}
          </a>
        ) : (
          <Link href={actual.destino} className={estilos.enlaceBanner}>
            {contenido}
          </Link>
        )}

        <button
          type="button"
          onClick={irSiguiente}
          aria-label="Siguiente diapositiva"
          className={estilos.flechaDerecha}
        >
          <IconoChevron direccion="derecha" />
        </button>
      </div>

      <div className={estilos.indicadores}>
        {DIAPOSITIVAS.map((diapositiva, i) => (
          <button
            key={diapositiva.id}
            type="button"
            onClick={() => setIndice(i)}
            aria-label={`Diapositiva ${i + 1} de ${DIAPOSITIVAS.length}`}
            aria-current={i === indice ? "true" : undefined}
            className={i === indice ? estilos.puntoActivo : estilos.punto}
          />
        ))}
      </div>
    </section>
  );
}
