"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import estilos from "./carrusel-portada.module.css";
import { IconoChevron } from "./ilustraciones-inicio";

const INTERVALO_MS = 4000;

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

function IconoPausa({ pausado }: { pausado: boolean }) {
  return pausado ? (
    <svg viewBox="0 0 16 16" width="12" height="12" fill="currentColor" aria-hidden="true">
      <path d="M4.5 3.2 12.5 8l-8 4.8V3.2Z" />
    </svg>
  ) : (
    <svg viewBox="0 0 16 16" width="12" height="12" fill="currentColor" aria-hidden="true">
      <rect x="3.5" y="3" width="3.2" height="10" rx="0.8" />
      <rect x="9.3" y="3" width="3.2" height="10" rx="0.8" />
    </svg>
  );
}

/** Carrusel de 4 banners con avance automático cada 4 segundos, pausa accesible y vista adaptada a celular. */
export function CarruselPortada() {
  const [indice, setIndice] = useState(0);
  const [pausado, setPausado] = useState(false);
  const [interactuando, setInteractuando] = useState(false);
  const actual = DIAPOSITIVAS[indice] ?? DIAPOSITIVAS[0];

  const irAnterior = () =>
    setIndice((valor) => (valor === 0 ? DIAPOSITIVAS.length - 1 : valor - 1));
  const irSiguiente = () =>
    setIndice((valor) => (valor === DIAPOSITIVAS.length - 1 ? 0 : valor + 1));

  // Con setTimeout dependiente de indice, cada clic manual reinicia los 4 s completos.
  // biome-ignore lint/correctness/useExhaustiveDependencies: indice reinicia la espera tras cada cambio.
  useEffect(() => {
    if (pausado || interactuando) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;

    const temporizador = setTimeout(() => {
      setIndice((valor) => (valor === DIAPOSITIVAS.length - 1 ? 0 : valor + 1));
    }, INTERVALO_MS);
    return () => clearTimeout(temporizador);
  }, [indice, pausado, interactuando]);

  const contenido = (
    <span key={actual.id} className={estilos.diapositiva}>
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
    </span>
  );

  return (
    <section
      className={estilos.carrusel}
      aria-roledescription="carrusel"
      aria-label="Banners principales de inicio"
      onMouseEnter={() => setInteractuando(true)}
      onMouseLeave={() => setInteractuando(false)}
      onFocus={() => setInteractuando(true)}
      onBlur={(evento) => {
        if (!evento.currentTarget.contains(evento.relatedTarget)) setInteractuando(false);
      }}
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
        <button
          type="button"
          onClick={() => setPausado((actualPausa) => !actualPausa)}
          aria-label={pausado ? "Reanudar carrusel" : "Pausar carrusel"}
          title={pausado ? "Reanudar carrusel" : "Pausar carrusel"}
          className={estilos.botonPausa}
        >
          <IconoPausa pausado={pausado} />
        </button>
      </div>
    </section>
  );
}
