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
