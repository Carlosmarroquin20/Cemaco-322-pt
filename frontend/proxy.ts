import { type NextRequest, NextResponse } from "next/server";

// El nonce cambia en cada petición: el navegador solo ejecuta los scripts que lo llevan, así que uno
// inyectado por un atacante no corre.
export function proxy(request: NextRequest) {
  const nonce = crypto.randomUUID();
  const enDesarrollo = process.env.NODE_ENV === "development";
  const politica = [
    "default-src 'self'",
    // En desarrollo, React usa eval y las herramientas de Next.js agregan estilos sin nonce.
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${enDesarrollo ? " 'unsafe-eval'" : ""}`,
    `style-src 'self' ${enDesarrollo ? "'unsafe-inline'" : `'nonce-${nonce}'`}`,
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");

  // Next.js lee la política de la petición para poner el nonce en sus propios scripts.
  const headers = new Headers(request.headers);
  headers.set("Content-Security-Policy", politica);

  const respuesta = NextResponse.next({ request: { headers } });
  respuesta.headers.set("Content-Security-Policy", politica);
  return respuesta;
}

export const config = { matcher: "/((?!api/|_next/static/).*)" };
