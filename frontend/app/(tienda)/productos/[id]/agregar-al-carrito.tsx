"use client";

import Link from "next/link";
import { useState } from "react";
import { agregarAlCarrito, LINEAS_MAXIMAS } from "../../carrito";
import { abrirPanelDelCarrito } from "../../panel-del-carrito";
import { SelectorDeCantidad } from "../../selector-de-cantidad";
import estilos from "./agregar-al-carrito.module.css";

type Props = { producto: string; nombre: string; className?: string };

export function AgregarAlCarrito({ producto, nombre, className }: Props) {
  const [cantidad, setCantidad] = useState(1);
  const [enCarrito, setEnCarrito] = useState<number | null>();

  function agregar() {
    const resultado = agregarAlCarrito(producto, cantidad);
    setEnCarrito(resultado);
    if (resultado !== null) abrirPanelDelCarrito();
  }

  return (
    <div className={estilos.zona}>
      <div className={estilos.fila}>
        <SelectorDeCantidad
          etiqueta={`Cantidad de ${nombre}`}
          valor={cantidad}
          alCambiar={setCantidad}
          className={estilos.cantidad}
        />
        <button type="button" onClick={agregar} className={className}>
          Agregar al carrito
        </button>
      </div>
      {/* Quien usa un lector de pantalla también se entera de que se agregó. */}
      <p role="status" className={estilos.aviso}>
        {enCarrito === null && `El carrito acepta hasta ${LINEAS_MAXIMAS} productos distintos.`}
        {enCarrito && (
          <>
            Tienes {enCarrito} en el carrito. <Link href="/carrito">Ver carrito</Link>
          </>
        )}
      </p>
    </div>
  );
}
