export type Metodo = "POST" | "PUT" | "DELETE";

/** Envía a la API una petición que modifica datos, con su token CSRF. Un archivo va tal cual; lo demás, como JSON. */
export async function enviar(metodo: Metodo, ruta: string, cuerpo?: unknown): Promise<Response> {
  // El token deja de servir al entrar o salir; pedir uno cada vez evita usar uno viejo.
  // Cada sesión tiene el suyo: el del panel no sirve en la cuenta de un cliente.
  const sesion = ruta.startsWith("/api/cuenta") ? "cuenta" : "panel";
  const { token } = await (await fetch(`/api/${sesion}/csrf`)).json();

  const esArchivo = cuerpo instanceof Blob;

  return fetch(ruta, {
    method: metodo,
    headers: {
      "Content-Type": esArchivo ? "application/octet-stream" : "application/json",
      RequestVerificationToken: token,
    },
    body: esArchivo ? cuerpo : JSON.stringify(cuerpo),
  });
}

/** Lo que salió mal y, si la API lo indica, el error de cada campo. */
export type Problema = { mensaje: string; campos: Record<string, string> };

/** Usa el texto general si no hubo respuesta o si la API no explicó el motivo. */
export async function leerProblema(respuesta: Response | null, general: string): Promise<Problema> {
  const problema = await respuesta?.json().catch(() => null);

  // Se puede entrar en otra pestaña sin perder lo que hay en esta. Al fallar un ingreso, la API explica el motivo.
  if (respuesta?.status === 401 && !problema?.detail)
    return {
      mensaje: "Tu sesión terminó. Entra de nuevo en otra pestaña y vuelve a intentarlo aquí.",
      campos: {},
    };

  if (respuesta?.status === 403 && !problema?.detail)
    return { mensaje: "No tienes permiso para realizar esta acción.", campos: {} };

  if (respuesta?.status === 404)
    return { mensaje: "Ya no existe. Puede que otra persona lo haya eliminado.", campos: {} };

  const campos: Record<string, string> = {};
  for (const [campo, errores] of Object.entries<string[]>(problema?.errors ?? {}))
    campos[campo] = errores.join(" ");
  return { mensaje: problema?.detail ?? general, campos };
}
