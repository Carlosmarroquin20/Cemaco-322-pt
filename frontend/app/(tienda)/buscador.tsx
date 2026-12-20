"use client";

import { useSearchParams } from "next/navigation";
import estilos from "./buscador.module.css";
import { IconoLupa } from "./iconos";

/** Un formulario normal: la búsqueda queda en la dirección y Atrás vuelve a la lista anterior. */
export function Buscador() {
  const buscado = useSearchParams().get("buscar") ?? "";

  return (
    <search className={estilos.buscador}>
      <form action="/productos" autoComplete="off" className={estilos.formulario}>
        {/* Con key, al ir a otra página muestra lo que se busca en ella. */}
        <input
          key={buscado}
          type="search"
          name="buscar"
          aria-label="Buscar productos"
          placeholder="¿Qué estás buscando?"
          required
          maxLength={100}
          defaultValue={buscado}
          className={estilos.entrada}
        />
        <button type="submit" aria-label="Buscar" className={estilos.boton}>
          <IconoLupa />
        </button>
      </form>
    </search>
  );
}
