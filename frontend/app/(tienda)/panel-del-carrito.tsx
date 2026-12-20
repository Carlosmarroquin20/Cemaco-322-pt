"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { formatearPrecio } from "../precio";
import {
  cambiarCantidad,
  interpretarCarrito,
  quitarDelCarrito,
  useCarritoGuardado,
} from "./carrito";
import estilos from "./panel-del-carrito.module.css";
import { SelectorDeCantidad } from "./selector-de-cantidad";

const EVENTO_ABRIR = "carrito-abrir";

type LineaRevisada = {
  productoId: string;
  nombre: string;
  precio: number;
  imagen: string;
  cantidad: number;
  subtotal: number;
};

type CarritoRevisado = {
  lineas: LineaRevisada[];
  noDisponibles: string[];
  total: number;
};

/** Abre la barra lateral «Mi Carreta» desde cualquier botón que agregue un producto. */
export function abrirPanelDelCarrito() {
  window.dispatchEvent(new Event(EVENTO_ABRIR));
}

function IconoCerrar() {
  return (
    <svg viewBox="0 0 20 20" width="20" height="20" fill="none" aria-hidden="true">
      <path
        d="M5 5l10 10M15 5 5 15"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

function IconoBasurero() {
  return (
    <svg viewBox="0 0 20 20" width="18" height="18" fill="none" aria-hidden="true">
      <path
        d="M4.5 5.5h11M8 3.5h4M6 5.5l.6 10a1.5 1.5 0 0 0 1.5 1.4h3.8a1.5 1.5 0 0 0 1.5-1.4l.6-10M8.5 8.5v5.2M11.5 8.5v5.2"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function PanelDelCarrito() {
  const guardado = useCarritoGuardado();
  const [abierto, setAbierto] = useState(false);
  const [revisado, setRevisado] = useState<CarritoRevisado>();
  const [fallo, setFallo] = useState(false);
  const [intento, setIntento] = useState(0);
  const [quitados, setQuitados] = useState(0);
  const botonCerrar = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const abrir = () => {
      setFallo(false);
      setQuitados(0);
      setAbierto(true);
    };
    window.addEventListener(EVENTO_ABRIR, abrir);
    return () => window.removeEventListener(EVENTO_ABRIR, abrir);
  }, []);

  useEffect(() => {
    if (!abierto) return;
    botonCerrar.current?.focus();

    const cerrarConEscape = (evento: KeyboardEvent) => {
      if (evento.key === "Escape") setAbierto(false);
    };
    window.addEventListener("keydown", cerrarConEscape);
    return () => window.removeEventListener("keydown", cerrarConEscape);
  }, [abierto]);

  // Solo consulta la API cuando el panel está abierto y hay productos guardados.
  // biome-ignore lint/correctness/useExhaustiveDependencies: intento solo sirve para reintentar.
  useEffect(() => {
    if (!abierto) return;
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
  }, [abierto, guardado, intento]);

  if (!abierto) return null;

  const lineas = interpretarCarrito(guardado);
  const cantidades = new Map(lineas.map((linea) => [linea.productoId, linea.cantidad]));
  const visibles = revisado?.lineas.filter(({ productoId }) => cantidades.has(productoId)) ?? [];
  const cerrar = () => setAbierto(false);

  return (
    <div className={estilos.capa}>
      <button
        type="button"
        aria-label="Cerrar fondo de Mi Carreta"
        className={estilos.fondo}
        onClick={cerrar}
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="titulo-mi-carreta"
        className={estilos.panel}
      >
        <header className={estilos.cabecera}>
          <button
            ref={botonCerrar}
            type="button"
            aria-label="Cerrar Mi Carreta"
            className={estilos.cerrar}
            onClick={cerrar}
          >
            <IconoCerrar />
          </button>
          <h2 id="titulo-mi-carreta" className={estilos.titulo}>
            Mi Carreta
          </h2>
        </header>

        <div className={estilos.cuerpo}>
          {quitados > 0 && (
            <p role="status" className={estilos.aviso}>
              {quitados === 1
                ? "Quitamos un producto que ya no está disponible."
                : `Quitamos ${quitados} productos que ya no están disponibles.`}
            </p>
          )}

          {lineas.length === 0 ? (
            <div className={estilos.estado}>
              <p>Tu carrito está vacío.</p>
              <Link href="/productos" className={estilos.botonVacio} onClick={cerrar}>
                Ver productos
              </Link>
            </div>
          ) : fallo ? (
            <div role="alert" className={estilos.estado}>
              <p>No pudimos cargar los precios del carrito.</p>
              <button
                type="button"
                className={estilos.reintentar}
                onClick={() => setIntento((antes) => antes + 1)}
              >
                Intentar de nuevo
              </button>
            </div>
          ) : !revisado ? (
            <p className={estilos.cargando}>Cargando tu carreta…</p>
          ) : (
            <ul aria-label="Productos en Mi Carreta" className={estilos.lista}>
              {visibles.map(({ productoId, nombre, precio, imagen, subtotal }) => {
                const cantidadActual = cantidades.get(productoId) ?? 1;
                return (
                  <li key={productoId} className={estilos.item}>
                    <Link
                      href={`/productos/${productoId}`}
                      className={estilos.marcoFoto}
                      onClick={cerrar}
                    >
                      {/* biome-ignore lint/performance/noImgElement: la misma razón que en la tarjeta de un producto. */}
                      <img
                        src={`/api/productos/${productoId}/imagenes/${imagen}?miniatura=true`}
                        alt=""
                        width={76}
                        height={76}
                        className={estilos.foto}
                      />
                    </Link>

                    <div className={estilos.info}>
                      <Link
                        href={`/productos/${productoId}`}
                        className={estilos.nombre}
                        onClick={cerrar}
                      >
                        {nombre}
                      </Link>
                      <p className={estilos.precio}>{formatearPrecio(subtotal)}</p>
                      {cantidadActual > 1 && (
                        <p className={estilos.unitario}>{formatearPrecio(precio)} c/u</p>
                      )}
                    </div>

                    <div className={estilos.controles}>
                      <SelectorDeCantidad
                        etiqueta={`Cantidad de ${nombre} en Mi Carreta`}
                        valor={cantidadActual}
                        alCambiar={(cantidad) => cambiarCantidad(productoId, cantidad)}
                        className={estilos.selector}
                      />
                      <button
                        type="button"
                        aria-label={`Quitar ${nombre}`}
                        title={`Quitar ${nombre}`}
                        className={estilos.quitar}
                        onClick={() => quitarDelCarrito(productoId)}
                      >
                        <IconoBasurero />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {lineas.length > 0 && revisado && !fallo && (
          <footer className={estilos.pie}>
            <div className={estilos.filaResumen}>
              <span>Subtotal</span>
              <span>{formatearPrecio(revisado.total)}</span>
            </div>
            <div className={estilos.filaTotal}>
              <span>Total</span>
              <strong>{formatearPrecio(revisado.total)}</strong>
            </div>
            <Link href="/carrito" className={estilos.botonVerCarreta} onClick={cerrar}>
              Ver carreta y pagar
            </Link>
          </footer>
        )}
      </aside>
    </div>
  );
}
