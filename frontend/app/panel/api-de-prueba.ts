import { vi } from "vitest";

/**
 * Sustituye la API: entrega el token CSRF cuando se pide y, para lo demás, las respuestas recibidas en
 * orden. Devuelve una función que lee las peticiones hechas, sin contar las del token.
 */
export function responder(...respuestas: (Response | Promise<Response>)[]) {
  const fetch = vi.fn(async (ruta: string, _peticion?: RequestInit) =>
    ruta === "/api/panel/csrf"
      ? Response.json({ token: "token-de-prueba" })
      : (respuestas.shift() ?? Response.error()),
  );
  vi.stubGlobal("fetch", fetch);

  return () =>
    fetch.mock.calls
      .filter(([ruta]) => ruta !== "/api/panel/csrf")
      .map(([ruta, peticion]) => {
        const cuerpo = peticion?.body;
        return [peticion?.method, ruta, typeof cuerpo === "string" ? JSON.parse(cuerpo) : cuerpo];
      });
}
