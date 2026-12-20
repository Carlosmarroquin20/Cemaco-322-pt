"use client";

import Link from "next/link";
import { interpretarCarrito, useCarritoGuardado } from "./carrito";
import estilos from "./encabezado.module.css";
import { IconoCarrito } from "./iconos";

export function ContadorDelCarrito() {
  const unidades = interpretarCarrito(useCarritoGuardado()).reduce(
    (suma, { cantidad }) => suma + cantidad,
    0,
  );

  return (
    <Link
      href="/carrito"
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
