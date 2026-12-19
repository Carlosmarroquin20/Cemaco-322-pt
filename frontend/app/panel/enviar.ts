/** Envía a la API una petición que modifica datos, con su token CSRF. */
export async function enviar(
  metodo: "POST" | "PUT" | "DELETE",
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

/** Lo que salió mal y, si la API lo indica, el error de cada campo. */
export type Problema = { mensaje: string; campos: Record<string, string> };

/** Usa el texto general si no hubo respuesta o si la API no explicó el motivo. */
export async function leerProblema(respuesta: Response | null, general: string): Promise<Problema> {
  // Se puede entrar en otra pestaña sin perder lo que hay en esta.
  if (respuesta?.status === 401)
    return {
      mensaje: "Tu sesión terminó. Entra de nuevo en otra pestaña y vuelve a intentarlo aquí.",
      campos: {},
    };

  const problema = await respuesta?.json().catch(() => null);
  const campos: Record<string, string> = {};
  for (const [campo, errores] of Object.entries<string[]>(problema?.errors ?? {}))
    campos[campo] = errores.join(" ");
  return { mensaje: problema?.detail ?? general, campos };
}
