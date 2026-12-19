/** Envía a la API una petición que modifica datos, con su token CSRF. */
export async function enviar(
  metodo: "POST" | "DELETE",
  ruta: string,
  cuerpo?: unknown,
): Promise<Response> {
  // El token deja de servir al entrar o salir; pedir uno cada vez evita usar uno viejo.
  const { token } = await (await fetch("/api/panel/csrf")).json();

  return fetch(ruta, {
    method: metodo,
    headers: { "Content-Type": "application/json", RequestVerificationToken: token },
    body: JSON.stringify(cuerpo),
  });
}

/** Devuelve el motivo que dio la API, o el texto general si no dio ninguno. */
export async function leerError(respuesta: Response | null, general: string): Promise<string> {
  // Se puede entrar en otra pestaña sin perder lo que hay en esta.
  if (respuesta?.status === 401)
    return "Tu sesión terminó. Entra de nuevo en otra pestaña y vuelve a intentarlo aquí.";

  const problema = await respuesta?.json().catch(() => null);
  return problema?.detail ?? general;
}
