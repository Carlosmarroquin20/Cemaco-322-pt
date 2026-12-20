"use client";

import { type MouseEvent, useRef, useState } from "react";
import estilos from "./galeria.module.css";

type Props = { producto: string; nombre: string; imagenes: string[] };
type Direccion = "inicial" | "siguiente" | "anterior";

const ULTIMO_PASO = 20;

function calcularPaso(posicion: number, tamano: number) {
  if (tamano <= 0) return ULTIMO_PASO / 2;
  const proporcion = Math.min(Math.max(posicion / tamano, 0), 1);
  return Math.round(proporcion * ULTIMO_PASO);
}

export function Galeria({ producto, nombre, imagenes }: Props) {
  const [elegida, setElegida] = useState(0);
  const [direccion, setDireccion] = useState<Direccion>("inicial");
  const marco = useRef<HTMLElement>(null);
  const ruta = (imagen?: string) => `/api/productos/${producto}/imagenes/${imagen}`;

  const conMiniaturas = imagenes.length > 1;

  function limpiarZoom() {
    if (!marco.current) return;
    delete marco.current.dataset.zx;
    delete marco.current.dataset.zy;
  }

  function elegirFoto(posicion: number) {
    if (posicion === elegida) return;
    setDireccion(posicion > elegida ? "siguiente" : "anterior");
    setElegida(posicion);
    limpiarZoom();
  }

  // Actualiza atributos data-* directo en el DOM para evitar re-renderizados de React al mover el puntero.
  function actualizarZoom(evento: MouseEvent<HTMLElement>) {
    const elemento = evento.currentTarget;
    const cuadro = elemento.getBoundingClientRect();
    const x = String(calcularPaso(evento.clientX - cuadro.left, cuadro.width));
    const y = String(calcularPaso(evento.clientY - cuadro.top, cuadro.height));
    if (elemento.dataset.zx !== x) elemento.dataset.zx = x;
    if (elemento.dataset.zy !== y) elemento.dataset.zy = y;
  }

  const claseSlide =
    direccion === "siguiente"
      ? estilos.deslizarSiguiente
      : direccion === "anterior"
        ? estilos.deslizarAnterior
        : estilos.diapositiva;

  return (
    <div className={conMiniaturas ? estilos.galeriaConMiniaturas : estilos.galeria}>
      <figure
        ref={marco}
        className={estilos.marcoPrincipal}
        onMouseMove={actualizarZoom}
        onMouseLeave={limpiarZoom}
      >
        <div key={elegida} className={claseSlide}>
          {/* biome-ignore lint/performance/noImgElement: el optimizador de Next.js guardaría la foto de un producto que luego se oculta. */}
          <img
            src={ruta(imagenes[elegida])}
            alt={conMiniaturas ? `${nombre}, foto ${elegida + 1} de ${imagenes.length}` : nombre}
            width={600}
            height={600}
            className={estilos.principal}
          />
        </div>
      </figure>
      {conMiniaturas && (
        <div className={estilos.miniaturas}>
          {imagenes.map((imagen, posicion) => (
            <button
              key={imagen}
              type="button"
              aria-label={`Ver la foto ${posicion + 1}`}
              aria-pressed={posicion === elegida}
              className={estilos.miniatura}
              onClick={() => elegirFoto(posicion)}
            >
              {/* biome-ignore lint/performance/noImgElement: la misma razón que en la foto principal. */}
              <img
                src={`${ruta(imagen)}?miniatura=true`}
                alt=""
                width={80}
                height={80}
                className={estilos.imagenMiniatura}
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
