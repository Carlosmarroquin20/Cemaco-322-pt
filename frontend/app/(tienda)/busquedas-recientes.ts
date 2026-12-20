const CLAVE = "busquedas-recientes";
const MAXIMAS = 5;

/** Se guardan solo en este navegador: la tienda no sabe qué busca cada persona. */
export function leerRecientes(): string[] {
  // El navegador puede bloquear el almacenamiento, y cualquiera puede cambiar lo guardado.
  try {
    const guardadas: unknown = JSON.parse(localStorage.getItem(CLAVE) ?? "[]");
    if (!Array.isArray(guardadas)) return [];
    return guardadas.filter((texto) => typeof texto === "string").slice(0, MAXIMAS);
  } catch {
    return [];
  }
}

export function guardarReciente(busqueda: string) {
  const nueva = busqueda.trim();
  if (!nueva) return;

  const otras = leerRecientes().filter((texto) => texto.toLowerCase() !== nueva.toLowerCase());
  try {
    localStorage.setItem(CLAVE, JSON.stringify([nueva, ...otras].slice(0, MAXIMAS)));
  } catch {
    // Sin almacenamiento no hay historial, pero la búsqueda sigue.
  }
}

export function borrarRecientes() {
  try {
    localStorage.removeItem(CLAVE);
  } catch {
    // Si está bloqueado, tampoco hay nada guardado.
  }
}
