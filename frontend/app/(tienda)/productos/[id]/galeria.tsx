"use client";

import { useState } from "react";
import estilos from "./galeria.module.css";

type Props = { producto: string; nombre: string; imagenes: string[] };

export function Galeria({ producto, nombre, imagenes }: Props) {
  const [elegida, setElegida] = useState(0);
  const ruta = (imagen?: string) => `/api/productos/${producto}/imagenes/${imagen}`;

  const conMiniaturas = imagenes.length > 1;

  return (
    <div className={conMiniaturas ? estilos.galeriaConMiniaturas : estilos.galeria}>
      <div className={estilos.marcoPrincipal}>
        {/* biome-ignore lint/performance/noImgElement: el optimizador de Next.js guardaría la foto de un producto que luego se oculta. */}
        <img
          src={ruta(imagenes[elegida])}
          alt={conMiniaturas ? `${nombre}, foto ${elegida + 1} de ${imagenes.length}` : nombre}
          width={600}
          height={600}
          className={estilos.principal}
        />
      </div>
      {conMiniaturas && (
        <div className={estilos.miniaturas}>
          {imagenes.map((imagen, posicion) => (
            <button
              key={imagen}
              type="button"
              aria-label={`Ver la foto ${posicion + 1}`}
              aria-pressed={posicion === elegida}
              className={estilos.miniatura}
              onClick={() => setElegida(posicion)}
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
