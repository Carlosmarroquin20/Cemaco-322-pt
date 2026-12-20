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
import { SITIO_CEMACO } from "../enlaces-de-cemaco";
import {
  IconoAutoservicio,
  IconoEnlaceExterno,
  IconoEscudo,
  IconoTarjetaPago,
} from "../ilustraciones-inicio";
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

const SERVICIOS_CARRITO = [
  {
    titulo: "Retirar en tienda",
    descripcion: "Consulta el servicio de autoservicio en cemaco.com.",
    destino: "/autoservicio",
    icono: IconoAutoservicio,
  },
  {
    titulo: "Garantía total",
    descripcion: "Conoce las condiciones de respaldo en cemaco.com.",
    destino: "/garantia-total",
    icono: IconoEscudo,
  },
  {
    titulo: "Métodos de pago",
    descripcion: "Revisa los medios aceptados en cemaco.com.",
    destino: "/metodos-de-pago",
    icono: IconoTarjetaPago,
  },
];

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
          <p className={estilos.textoVacio}>Tu carrito está vacío.</p>
          <p className={estilos.subtextoVacio}>
            Explora el catálogo de cocina y mesa para agregar productos a tu carreta.
          </p>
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
        <p className={estilos.textoVacio}>No pudimos cargar los precios del carrito.</p>
        <button
          type="button"
          className={estilos.botonReintentar}
          onClick={() => setIntento((antes) => antes + 1)}
        >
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
        <div className={estilos.tabla}>
          <div className={estilos.cabeceraTabla} aria-hidden="true">
            <span>Producto</span>
            <span className={estilos.colCentrada}>Precio</span>
            <span className={estilos.colCentrada}>Cantidad</span>
            <span className={estilos.colDerecha}>Subtotal</span>
            <span />
          </div>

          <ul aria-label="Productos en el carrito" className={estilos.lineas}>
            {visibles.map(({ productoId, nombre, precio, imagen, subtotal }) => (
              <li key={productoId} className={estilos.linea}>
                <div className={estilos.producto}>
                  <span className={estilos.marcoImagen}>
                    {/* biome-ignore lint/performance/noImgElement: la misma razón que en la tarjeta de un producto. */}
                    <img
                      src={`/api/productos/${productoId}/imagenes/${imagen}?miniatura=true`}
                      alt=""
                      width={80}
                      height={80}
                      className={estilos.imagen}
                    />
                  </span>
                  <div className={estilos.datos}>
                    <Link href={`/productos/${productoId}`} className={estilos.nombre}>
                      {nombre}
                    </Link>
                    <span className={estilos.precioMovil}>{formatearPrecio(precio)} c/u</span>
                  </div>
                </div>

                <span className={estilos.precio}>{formatearPrecio(precio)}</span>

                <div className={estilos.celdaCantidad}>
                  <SelectorDeCantidad
                    etiqueta={`Cantidad de ${nombre}`}
                    valor={cantidades.get(productoId) ?? 1}
                    alCambiar={(cantidad) => cambiarCantidad(productoId, cantidad)}
                    className={estilos.cantidad}
                  />
                </div>

                <span className={estilos.subtotal}>{formatearPrecio(subtotal)}</span>

                <button
                  type="button"
                  aria-label={`Quitar ${nombre}`}
                  title={`Quitar ${nombre}`}
                  onClick={() => quitarDelCarrito(productoId)}
                  className={estilos.quitar}
                >
                  <IconoBasurero />
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className={estilos.zonaInferior}>
          <div className={estilos.columnaServicios}>
            <Link href="/productos" className={estilos.seguirComprando}>
              Seguir comprando
            </Link>
            <div className={estilos.servicios}>
              {SERVICIOS_CARRITO.map(({ titulo, descripcion, destino, icono: Icono }) => (
                <a
                  key={titulo}
                  href={new URL(destino, SITIO_CEMACO).href}
                  className={estilos.servicio}
                >
                  <span className={estilos.iconoServicio}>
                    <Icono />
                  </span>
                  <span className={estilos.textoServicio}>
                    <span className={estilos.tituloServicio}>
                      {titulo}
                      <IconoEnlaceExterno className={estilos.iconoExterno} />
                    </span>
                    <span className={estilos.descripcionServicio}>{descripcion}</span>
                  </span>
                </a>
              ))}
            </div>
          </div>

          <aside aria-label="Resumen" className={estilos.resumen}>
            <div className={estilos.filaSubtotal}>
              <span>Subtotal</span>
              <span>{formatearPrecio(revisado.total)}</span>
            </div>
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
      </div>
    </>
  );
}
