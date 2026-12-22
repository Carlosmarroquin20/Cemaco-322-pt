import type { BorradorDeReclamo } from "../borrador-de-reclamo";

export const MENSAJE_MAXIMO = 500;
// Igual que la API: más mensajes los rechaza, y una conversación larga cuesta más en cada respuesta.
export const MENSAJES_ENVIADOS = 12;

export type LineaPropuesta = {
  productoId: string;
  nombre: string;
  precio: number;
  imagen: string;
  cantidad: number;
  subtotal: number;
};

export type Propuesta = { lineas: LineaPropuesta[]; total: number };

export type Mensaje = {
  rol: "cliente" | "asistente";
  texto: string;
  propuesta?: Propuesta;
  /** Sin enviar: el cliente elige el pedido y lo revisa. */
  reclamo?: BorradorDeReclamo;
};

export type Resultado =
  | { tipo: "respuesta"; mensaje: Mensaje; abrirProductoId: string | null }
  | { tipo: "limite" | "no-disponible" | "error" };

const UUID = /^[0-9a-f-]{36}$/i;
const RUTA_DE_PRODUCTO = /^\/productos\/([0-9a-f-]{36})$/;

/** El producto que el cliente está viendo, para que el asistente sepa de cuál le pregunta. */
export function productoDeLaRuta(ruta: string) {
  return RUTA_DE_PRODUCTO.exec(ruta)?.[1] ?? null;
}

export async function estaDisponible() {
  try {
    const respuesta = await fetch("/api/asistente");
    return respuesta.ok && ((await respuesta.json()) as { disponible: boolean }).disponible;
  } catch {
    return false;
  }
}

export async function consultar(
  mensajes: Mensaje[],
  productoId: string | null,
): Promise<Resultado> {
  try {
    const respuesta = await fetch("/api/asistente", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        // Las tarjetas no se envían: los precios siempre los pone la API.
        mensajes: mensajes.slice(-MENSAJES_ENVIADOS).map(({ rol, texto }) => ({ rol, texto })),
        productoId,
      }),
    });
    if (respuesta.status === 429) return { tipo: "limite" };
    if (respuesta.status === 503) return { tipo: "no-disponible" };
    if (!respuesta.ok) return { tipo: "error" };

    const { texto, propuesta, abrirProductoId, reclamo } = (await respuesta.json()) as {
      texto: string;
      propuesta: Propuesta | null;
      abrirProductoId?: string | null;
      reclamo?: BorradorDeReclamo | null;
    };
    return {
      tipo: "respuesta",
      mensaje: {
        rol: "asistente",
        texto,
        propuesta: propuesta ?? undefined,
        reclamo: reclamo ?? undefined,
      },
      abrirProductoId:
        typeof abrirProductoId === "string" && UUID.test(abrirProductoId) ? abrirProductoId : null,
    };
  } catch {
    return { tipo: "error" };
  }
}
