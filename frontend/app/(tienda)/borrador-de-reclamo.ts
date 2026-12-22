import { MOTIVOS, type MotivoDeReclamo } from "../reclamos";

const CLAVE = "borrador-de-reclamo";

export type BorradorDeReclamo = { motivo: MotivoDeReclamo; descripcion: string };

/**
 * Lleva al formulario lo que preparó el asistente. No va en la dirección porque quedaría en el historial y en los
 * registros. Sigue ahí si antes hay que iniciar sesión, y se borra al cerrar la pestaña.
 */
export function guardarBorrador(borrador: BorradorDeReclamo) {
  try {
    sessionStorage.setItem(CLAVE, JSON.stringify(borrador));
  } catch {
    // Sin almacenamiento, el cliente escribe el texto en el formulario.
  }
}

export function leerBorrador(): BorradorDeReclamo | null {
  try {
    const guardado = JSON.parse(sessionStorage.getItem(CLAVE) ?? "null");
    return Object.hasOwn(MOTIVOS, guardado?.motivo) && typeof guardado.descripcion === "string"
      ? guardado
      : null;
  } catch {
    return null;
  }
}

/** Al enviarlo: el siguiente reclamo empieza vacío. */
export function olvidarBorrador() {
  try {
    sessionStorage.removeItem(CLAVE);
  } catch {
    // No se había podido guardar.
  }
}
