"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { formatearPrecio } from "../../precio";
import {
  cambiarCantidad,
  interpretarCarrito,
  quitarDelCarrito,
  useCarritoGuardado,
} from "../carrito";
import { SelectorDeCantidad } from "../selector-de-cantidad";
import estilos from "./page.module.css";

type LineaRevisada = {
  productoId: string;
  nombre: string;
  precio: number;
  imagen: string;
  cantidad: number;
  subtotal: number;
};

type CarritoRevisado = { lineas: LineaRevisada[]; noDisponibles: string[]; total: number };

export function ContenidoDelCarrito() {
  const guardado = useCarritoGuardado();
  const [revisado, setRevisado] = useState<CarritoRevisado>();
  const [fallo, setFallo] = useState(false);
  const [intento, setIntento] = useState(0);
  const [quitados, setQuitados] = useState(0);
  const lineas = interpretarCarrito(guardado);
  const cantidades = new Map(lineas.map((linea) => [linea.productoId, linea.cantidad]));

  // Cada cambio vuelve a pedir los precios: así siempre son los de ahora y no los de cuando se agregó.
  // biome-ignore lint/correctness/useExhaustiveDependencies: intento solo sirve para reintentar.
  useEffect(() => {
    const lineas = interpretarCarrito(guardado);
    if (lineas.length === 0) return;

    const consulta = new AbortController();
    fetch("/api/carrito", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lineas }),
      signal: consulta.signal,
    })
      .then((respuesta) => (respuesta.ok ? respuesta.json() : Promise.reject()))
      .then((carrito: CarritoRevisado) => {
        setFallo(false);
        setRevisado(carrito);
        if (carrito.noDisponibles.length > 0) {
          setQuitados((antes) => antes + carrito.noDisponibles.length);
          quitarDelCarrito(...carrito.noDisponibles);
        }
      })
      .catch(() => {
        if (!consulta.signal.aborted) setFallo(true);
      });
    return () => consulta.abort();
  }, [guardado, intento]);

  // En el servidor no se sabe qué hay guardado: sin esto, se vería un instante "vacío".
  if (guardado === undefined) return null;

  const aviso = quitados > 0 && (
    <p role="status" className={estilos.aviso}>
      {quitados === 1
        ? "Quitamos un producto que ya no está disponible."
        : `Quitamos ${quitados} productos que ya no están disponibles.`}
    </p>
  );

  if (lineas.length === 0) {
    return (
      <>
        {aviso}
        <div className={estilos.vacio}>
          <p>Tu carrito está vacío.</p>
          <Link href="/productos" className={estilos.botonSecundario}>
            Ver productos
          </Link>
        </div>
      </>
    );
  }

  if (fallo) {
    return (
      <div role="alert" className={estilos.vacio}>
        <p>No pudimos cargar los precios del carrito.</p>
        <button type="button" onClick={() => setIntento((antes) => antes + 1)}>
          Intentar de nuevo
        </button>
      </div>
    );
  }

  if (!revisado) return <p className={estilos.cargando}>Cargando el carrito…</p>;

  // Lo que se acaba de quitar desaparece sin esperar la respuesta.
  const visibles = revisado.lineas.filter(({ productoId }) => cantidades.has(productoId));

  return (
    <>
      {aviso}
      <div className={estilos.contenido}>
        <ul aria-label="Productos en el carrito" className={estilos.lineas}>
          {visibles.map(({ productoId, nombre, precio, imagen, subtotal }) => (
            <li key={productoId} className={estilos.linea}>
              {/* biome-ignore lint/performance/noImgElement: la misma razón que en la tarjeta de un producto. */}
              <img
                src={`/api/productos/${productoId}/imagenes/${imagen}?miniatura=true`}
                alt=""
                width={80}
                height={80}
                className={estilos.imagen}
              />
              <div className={estilos.datos}>
                <Link href={`/productos/${productoId}`} className={estilos.nombre}>
                  {nombre}
                </Link>
                <span className={estilos.precio}>{formatearPrecio(precio)} c/u</span>
              </div>
              <SelectorDeCantidad
                etiqueta={`Cantidad de ${nombre}`}
                valor={cantidades.get(productoId) ?? 1}
                alCambiar={(cantidad) => cambiarCantidad(productoId, cantidad)}
                className={estilos.cantidad}
              />
              <span className={estilos.subtotal}>{formatearPrecio(subtotal)}</span>
              <button
                type="button"
                aria-label={`Quitar ${nombre}`}
                onClick={() => quitarDelCarrito(productoId)}
                className={estilos.quitar}
              >
                Quitar
              </button>
            </li>
          ))}
        </ul>

        <aside aria-label="Resumen" className={estilos.resumen}>
          <p className={estilos.total}>
            Total <strong>{formatearPrecio(revisado.total)}</strong>
          </p>
          <button
            type="button"
            disabled
            aria-describedby="aviso-pago"
            className={estilos.continuar}
          >
            Continuar compra
          </button>
          <p id="aviso-pago" className={estilos.avisoPago}>
            El pago estará disponible próximamente.
          </p>
        </aside>
      </div>
    </>
  );
}
