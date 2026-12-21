"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { MouseEvent } from "react";
import { interpretarCarrito, useCarritoGuardado } from "./carrito";
import estilos from "./encabezado.module.css";
import { IconoCarrito } from "./iconos";
import { abrirPanelDelCarrito } from "./panel-del-carrito";

export function ContadorDelCarrito() {
  const ruta = usePathname();
  const unidades = interpretarCarrito(useCarritoGuardado()).reduce(
    (suma, { cantidad }) => suma + cantidad,
    0,
  );

  function alPulsar(evento: MouseEvent<HTMLAnchorElement>) {
    // Permite abrir en otra pestaña con Ctrl/Cmd/clic medio; en /carrito ya se ve la página completa.
    if (evento.metaKey || evento.ctrlKey || evento.shiftKey || evento.altKey || evento.button !== 0)
      return;
    if (ruta === "/carrito") return;
    evento.preventDefault();
    abrirPanelDelCarrito();
  }

  return (
    <Link
      href="/carrito"
      onClick={alPulsar}
      className={estilos.accion}
      aria-label={unidades > 0 ? `Carrito, ${unidades} en total` : "Carrito"}
    >
      <span className={estilos.iconoConContador}>
        <IconoCarrito className={estilos.iconoAccion} />
        {unidades > 0 && <span className={estilos.contador}>{unidades}</span>}
      </span>
      <span>Carrito</span>
    </Link>
  );
}
