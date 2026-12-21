const CLAVE = "intento-de-pago";

/**
 * Identifica una compra: mientras el carrito sea el mismo, el intento también, aunque se recargue la página o se pague
 * en otra pestaña. Con él, la API reconoce un pago repetido y no lo cobra otra vez.
 */
export function leerIntento(carrito: string): string {
  try {
    const guardado = JSON.parse(localStorage.getItem(CLAVE) ?? "null");
    if (guardado?.carrito === carrito && typeof guardado.id === "string") return guardado.id;
  } catch {
    // Dañado o sin almacenamiento: se crea uno nuevo.
  }

  const id = crypto.randomUUID();
  try {
    localStorage.setItem(CLAVE, JSON.stringify({ carrito, id }));
  } catch {
    // Sin almacenamiento, volver a cargar la página cuenta como otra compra.
  }
  return id;
}

/** Al terminar: comprar lo mismo otra vez es una compra nueva. */
export function olvidarIntento() {
  try {
    localStorage.removeItem(CLAVE);
  } catch {
    // No se había podido guardar.
  }
}
