import type { ReactNode } from "react";
import { IconoFlechaAbajo } from "./iconos";
import estilos from "./menu-desplegable.module.css";

type Props = { id: string; titulo: string; children: ReactNode };

/** El navegador lo abre y lo cierra, también con Escape o al hacer clic afuera. No necesita JavaScript. */
export function MenuDesplegable({ id, titulo, children }: Props) {
  return (
    <>
      <button type="button" popoverTarget={id} className={estilos.boton}>
        <span>{titulo}</span>
        <IconoFlechaAbajo className={estilos.flecha} />
      </button>
      <div id={id} popover="auto" className={estilos.panel}>
        <p className={estilos.tituloPanel}>{titulo}</p>
        {children}
      </div>
    </>
  );
}
