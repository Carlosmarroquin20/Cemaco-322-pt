import Link from "next/link";
import estilos from "./buscador.module.css";

/** Un formulario normal: la búsqueda queda en la dirección y Atrás vuelve a la lista anterior. */
export function Buscador({ texto }: { texto: string }) {
  return (
    <search>
      <form action="/panel" className={estilos.buscador}>
        <input
          type="search"
          name="buscar"
          aria-label="Buscar por nombre o SKU"
          placeholder="Buscar por nombre o SKU"
          maxLength={150}
          defaultValue={texto}
        />
        <button type="submit">Buscar</button>
        {texto && <Link href="/panel">Ver todos</Link>}
      </form>
    </search>
  );
}
