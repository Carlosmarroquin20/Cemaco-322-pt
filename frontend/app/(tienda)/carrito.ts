import { useSyncExternalStore } from "react";

/** Solo qué y cuánto. El precio lo da siempre la API: lo guardado aquí lo puede cambiar cualquiera. */
export type LineaGuardada = { productoId: string; cantidad: number };

// Los mismos límites que valida la API; aquí solo evitan enviarle algo que va a rechazar.
export const CANTIDAD_MAXIMA = 10;
export const LINEAS_MAXIMAS = 50;

const CLAVE = "carrito";
const AVISO = "carrito-cambiado";

function leerTexto() {
  try {
    return localStorage.getItem(CLAVE);
  } catch {
    return null;
  }
}

/** Lo guardado puede estar dañado o haberse editado a mano: se descarta lo que no tiene sentido. */
export function interpretarCarrito(texto: string | null | undefined): LineaGuardada[] {
  let guardado: unknown;
  try {
    guardado = JSON.parse(texto ?? "[]");
  } catch {
    return [];
  }
  if (!Array.isArray(guardado)) return [];

  const lineas: LineaGuardada[] = [];
  for (const { productoId, cantidad } of guardado.filter((linea) => linea instanceof Object)) {
    const valida =
      typeof productoId === "string" &&
      Number.isInteger(cantidad) &&
      cantidad >= 1 &&
      cantidad <= CANTIDAD_MAXIMA;
    if (valida && !lineas.some((otra) => otra.productoId === productoId)) {
      lineas.push({ productoId, cantidad });
    }
  }
  return lineas.slice(0, LINEAS_MAXIMAS);
}

export const leerCarrito = () => interpretarCarrito(leerTexto());

function guardar(lineas: LineaGuardada[]) {
  try {
    localStorage.setItem(CLAVE, JSON.stringify(lineas));
  } catch {
    // Sin almacenamiento, el carrito dura lo que dure la página.
  }
  window.dispatchEvent(new Event(AVISO));
}

/** @returns Cuántas quedan en el carrito, o null si ya tiene el máximo de productos distintos. */
export function agregarAlCarrito(productoId: string, cantidad: number) {
  const lineas = leerCarrito();
  const existente = lineas.find((linea) => linea.productoId === productoId);
  if (existente) {
    existente.cantidad = Math.min(existente.cantidad + cantidad, CANTIDAD_MAXIMA);
  } else if (lineas.length >= LINEAS_MAXIMAS) {
    return null;
  } else {
    lineas.push({ productoId, cantidad: Math.min(cantidad, CANTIDAD_MAXIMA) });
  }
  guardar(lineas);
  return existente?.cantidad ?? Math.min(cantidad, CANTIDAD_MAXIMA);
}

export function cambiarCantidad(productoId: string, cantidad: number) {
  guardar(
    leerCarrito().map((linea) =>
      linea.productoId === productoId ? { ...linea, cantidad } : linea,
    ),
  );
}

export function quitarDelCarrito(...productos: string[]) {
  guardar(leerCarrito().filter((linea) => !productos.includes(linea.productoId)));
}

export const vaciarCarrito = () => guardar([]);

function suscribir(avisar: () => void) {
  window.addEventListener(AVISO, avisar);
  // Así se actualiza también si se cambia en otra pestaña.
  window.addEventListener("storage", avisar);
  return () => {
    window.removeEventListener(AVISO, avisar);
    window.removeEventListener("storage", avisar);
  };
}

/**
 * El carrito guardado, actualizado cada vez que cambia. Devuelve el texto y no la lista porque React compara con
 * ===: una lista nueva en cada lectura lo haría dibujar sin fin. En el servidor no se sabe: undefined.
 */
export function useCarritoGuardado(): string | null | undefined {
  return useSyncExternalStore(suscribir, leerTexto, () => undefined);
}
