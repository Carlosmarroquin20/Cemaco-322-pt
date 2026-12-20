import Link from "next/link";
import estilos from "./buscador.module.css";
import { IconoLupaPanel } from "./iconos-panel";

type Props = {
  texto: string;
  filtro?: string;
};

/** Un formulario normal: la búsqueda queda en la dirección y Atrás vuelve a la lista anterior. */
export function Buscador({ texto, filtro }: Props) {
  return (
    <search className={estilos.contenedor}>
      <form action="/panel" className={estilos.buscador}>
        {filtro && <input type="hidden" name="filtro" value={filtro} />}
        <div className={estilos.cajaEntrada}>
          <IconoLupaPanel className={estilos.iconoLupa} />
          <input
            type="search"
            name="buscar"
            aria-label="Buscar por nombre o SKU"
            placeholder="Buscar por nombre o SKU..."
            maxLength={150}
            defaultValue={texto}
            className={estilos.entrada}
          />
        </div>
        <button type="submit" className={estilos.botonBuscar}>
          Buscar
        </button>
        {texto && (
          <Link
            href={filtro ? `/panel?${new URLSearchParams({ filtro })}` : "/panel"}
            className={estilos.limpiar}
          >
            Ver todos
          </Link>
        )}
      </form>
    </search>
  );
}
