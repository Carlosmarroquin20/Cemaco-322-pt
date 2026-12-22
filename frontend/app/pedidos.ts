/** Los estados que envía la API y cómo se le muestran a una persona. */
export const ESTADOS = {
  Recibido: "Recibido",
  Preparando: "Preparando",
  EnCamino: "En camino",
  ListoParaRecoger: "Listo para recoger",
  Entregado: "Entregado",
  Cancelado: "Cancelado",
};

export type EstadoDePedido = keyof typeof ESTADOS;

export type LineaDePedido = {
  productoId: string;
  nombre: string;
  precio: number;
  cantidad: number;
  subtotal: number;
};

/** Lo que muestran las listas del panel y del cliente. */
export type PedidoEnLista = {
  id: string;
  numero: number;
  creadoEn: string;
  recibe: string;
  tienda: string | null;
  total: number;
  estado: EstadoDePedido;
};
