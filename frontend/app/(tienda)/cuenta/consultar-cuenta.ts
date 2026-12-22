import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import type { Pagina } from "../../paginacion";
import type { EstadoDePedido, LineaDePedido, PedidoEnLista } from "../../pedidos";

export type TarjetaDelCliente = { ultimosCuatro: string; vence: string; saldo: number };

/** Un pedido ya pagado. */
export type Pedido = PedidoEnLista & {
  telefono: string;
  direccion: string | null;
  lineas: LineaDePedido[];
  costoDeEnvio: number;
  ultimosCuatro: string;
  /** Las estaciones del avance, en orden. Sin fecha si todavía no llega ahí. */
  pasos: { estado: EstadoDePedido; fecha: string | null }[];
};

/** A dónde ir después de entrar. Son solo dos: una dirección escrita en el enlace podría llevar a otro sitio. */
export type Destino = "/cuenta" | "/pago";

/** Para que entrar o crear una cuenta en medio de una compra regrese al pago. */
export const conDestino = (ruta: "/cuenta/entrar" | "/cuenta/crear", destino: Destino) =>
  destino === "/pago" ? `${ruta}?continuar=pago` : ruta;

export const leerDestino = (continuar: unknown): Destino =>
  continuar === "pago" ? "/pago" : "/cuenta";

async function consultar(ruta: string, destino: Destino = "/cuenta") {
  const respuesta = await fetch(`${process.env.API_URL}/api/cuenta${ruta}`, {
    headers: { cookie: (await cookies()).toString() },
    cache: "no-store",
  });

  if (respuesta.status === 401) redirect(conDestino("/cuenta/entrar", destino));
  // 400 es una dirección mal escrita, por ejemplo ?pagina=abc: para quien la abre, tampoco existe.
  if (respuesta.status === 404 || respuesta.status === 400) notFound();
  if (!respuesta.ok) throw new Error(`La API respondió ${respuesta.status} en la cuenta.`);
  return respuesta.json();
}

export const leerCorreo = async (): Promise<string | null> =>
  ((await consultar("/sesion")) as { correo: string | null }).correo;

export const leerTarjeta = (destino?: Destino): Promise<TarjetaDelCliente> =>
  consultar("/tarjeta", destino);

export const leerPedidos = (pagina: string): Promise<Pagina<PedidoEnLista>> =>
  consultar(`/pedidos?${new URLSearchParams({ pagina })}`);

export const leerPedido = (id: string): Promise<Pedido> =>
  consultar(`/pedidos/${encodeURIComponent(id)}`);

/** Para entrar o crear una cuenta: quien ya tiene sesión no necesita esas páginas. */
export async function exigirSinSesion(destino: Destino) {
  if (await leerCorreo()) redirect(destino);
}
