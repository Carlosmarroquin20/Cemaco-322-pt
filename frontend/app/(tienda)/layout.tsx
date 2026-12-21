import type { ReactNode } from "react";
import { Asistente } from "./asistente/asistente";
import { Encabezado } from "./encabezado";
import { PanelDelCarrito } from "./panel-del-carrito";
import { PieDePagina } from "./pie-de-pagina";
import estilos from "./tienda.module.css";

export default function TiendaLayout({ children }: { children: ReactNode }) {
  return (
    <div className={estilos.tienda}>
      <a href="#contenido" className={estilos.saltar}>
        Saltar al contenido
      </a>
      <Encabezado />
      <div id="contenido" className={estilos.contenido}>
        {children}
      </div>
      <PieDePagina />
      <PanelDelCarrito />
      <Asistente />
    </div>
  );
}
