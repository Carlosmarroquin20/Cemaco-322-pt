import { MOTIVOS } from "../../reclamos";
import type { BorradorDeReclamo } from "../borrador-de-reclamo";

export const MENSAJE_MAXIMO = 500;
// Igual que la API: más mensajes los rechaza, y una conversación larga cuesta más en cada respuesta.
export const MENSAJES_ENVIADOS = 12;
export const TOTAL_CARACTERES_MAXIMOS = 6000;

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
  | { tipo: "limite" | "ocupado" | "no-disponible" | "error" };

const UUID = /^[0-9a-f-]{36}$/i;
const RUTA_DE_PRODUCTO = /^\/productos\/([0-9a-f-]{36})$/;

function prepararMensajes(mensajes: Mensaje[]) {
  // Las tarjetas no se envían: los precios siempre los pone la API.
  const lista = mensajes.slice(-MENSAJES_ENVIADOS).map(({ rol, texto }) => ({ rol, texto }));
  let total = lista.reduce((suma, item) => suma + item.texto.length, 0);
  while (total > TOTAL_CARACTERES_MAXIMOS && lista.length > 1) {
    const quitado = lista.shift();
    if (quitado) total -= quitado.texto.length;
  }
  return lista;
}

function leerReclamoValido(valor: unknown): BorradorDeReclamo | undefined {
  if (!valor || typeof valor !== "object") return undefined;
  const { motivo, descripcion } = valor as Record<string, unknown>;
  if (
    typeof motivo === "string" &&
    Object.hasOwn(MOTIVOS, motivo) &&
    typeof descripcion === "string" &&
    descripcion.trim().length > 0
  ) {
    return { motivo: motivo as BorradorDeReclamo["motivo"], descripcion };
  }
  return undefined;
}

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
        mensajes: prepararMensajes(mensajes),
        productoId,
      }),
    });
    if (respuesta.status === 429) return { tipo: "limite" };
    if (respuesta.status === 503) {
      // Con Retry-After solo hay mucha demanda: se puede volver a intentar en unos segundos.
      return { tipo: respuesta.headers.has("Retry-After") ? "ocupado" : "no-disponible" };
    }
    if (!respuesta.ok) return { tipo: "error" };

    const { texto, propuesta, abrirProductoId, reclamo } = (await respuesta.json()) as {
      texto: string;
      propuesta: Propuesta | null;
      abrirProductoId?: string | null;
      reclamo?: unknown;
    };
    return {
      tipo: "respuesta",
      mensaje: {
        rol: "asistente",
        texto,
        propuesta: propuesta ?? undefined,
        reclamo: leerReclamoValido(reclamo),
      },
      abrirProductoId:
        typeof abrirProductoId === "string" && UUID.test(abrirProductoId) ? abrirProductoId : null,
    };
  } catch {
    return { tipo: "error" };
  }
}
