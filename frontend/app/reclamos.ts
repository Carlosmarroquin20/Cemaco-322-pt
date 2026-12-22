/** Los motivos y estados que usa la API y cómo se le muestran a una persona. */
export const MOTIVOS = {
  Garantia: "Garantía",
  Devolucion: "Devolución",
  Entrega: "Problema con la entrega",
  Otro: "Otro",
};

export const ESTADOS_DE_RECLAMO = {
  Abierto: "Abierto",
  EnRevision: "En revisión",
  Cerrado: "Cerrado",
};

export type MotivoDeReclamo = keyof typeof MOTIVOS;

/** Lo máximo que acepta la API en el reclamo y en su respuesta. */
export const TEXTO_MAXIMO = 1000;

/** Lo que ven tanto el cliente como el personal. */
export type Reclamo = {
  id: string;
  numero: number;
  pedidoId: string;
  numeroDePedido: number;
  motivo: MotivoDeReclamo;
  descripcion: string;
  creadoEn: string;
  estado: keyof typeof ESTADOS_DE_RECLAMO;
  /** Nula hasta que se cierra. */
  respuesta: string | null;
  atendidoEn: string | null;
};
