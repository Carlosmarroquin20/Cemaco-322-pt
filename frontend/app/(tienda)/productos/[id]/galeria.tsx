"use client";

import { useState } from "react";
import estilos from "./galeria.module.css";

type Props = { producto: string; nombre: string; imagenes: string[] };

export function Galeria({ producto, nombre, imagenes }: Props) {
  const [elegida, setElegida] = useState(0);
  const ruta = (imagen?: string) => `/api/productos/${producto}/imagenes/${imagen}`;

  return (
    <div className={estilos.galeria}>
      {/* biome-ignore lint/performance/noImgElement: el optimizador de Next.js guardaría la foto de un producto que luego se oculta. */}
      <img
        src={ruta(imagenes[elegida])}
        alt={imagenes.length > 1 ? `${nombre}, foto ${elegida + 1} de ${imagenes.length}` : nombre}
        width={600}
        height={600}
        className={estilos.principal}
      />
      {imagenes.length > 1 && (
        <div className={estilos.miniaturas}>
          {imagenes.map((imagen, posicion) => (
            <button
              key={imagen}
              type="button"
              aria-label={`Ver la foto ${posicion + 1}`}
              aria-pressed={posicion === elegida}
              onClick={() => setElegida(posicion)}
            >
              {/* biome-ignore lint/performance/noImgElement: la misma razón que en la foto principal. */}
              <img src={`${ruta(imagen)}?miniatura=true`} alt="" width={80} height={80} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
