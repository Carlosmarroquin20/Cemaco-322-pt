import type { Metadata } from "next";
import Link from "next/link";
import { formatearFecha } from "../../../fecha";
import {
  ESTADOS,
  type EstadoDePedido,
  type LineaDePedido,
  type PedidoEnLista,
} from "../../../pedidos";
import { formatearPrecio } from "../../../precio";
import { consultar } from "../../consultar";
import { Encabezado } from "../../encabezado";
import { IconoFlechaIzquierda } from "../../iconos-panel";
import comunes from "../../panel.module.css";
import { exigirSesion } from "../../sesion";
import estilos from "../pedidos.module.css";
import { AccionesDelPedido } from "./acciones-del-pedido";

export const metadata: Metadata = { title: "Pedido | Cemaco 322 PT" };

type PedidoDelPanel = PedidoEnLista & {
  telefono: string;
  direccion: string | null;
  lineas: LineaDePedido[];
  costoDeEnvio: number;
  /** El único estado al que puede avanzar; nulo si ya terminó. */
  siguiente: EstadoDePedido | null;
  sePuedeCancelar: boolean;
  /** El responsable es nulo en el primero: lo hizo el cliente al pagar. */
  cambios: { estado: EstadoDePedido; fecha: string; responsable: string | null }[];
};

export default async function Page({ params }: PageProps<"/panel/pedidos/[id]">) {
  const { id } = await params;
  const [sesion, pedido] = await Promise.all([
    exigirSesion(),
    consultar<PedidoDelPanel>(`/pedidos/${encodeURIComponent(id)}`),
  ]);

  return (
    <div className={comunes.fondoPanel}>
      <Encabezado sesion={sesion} actual="pedidos" />
      <main className={comunes.contenido}>
        <nav aria-label="Ruta de navegación" className={comunes.migas}>
          <Link href="/panel/pedidos">Pedidos</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">Pedido {pedido.numero}</span>
        </nav>

        <div className={comunes.titulo}>
          <div>
            <h1 className={comunes.encabezadoPagina}>
              Pedido {pedido.numero}
              <span role="status" className={estilos.estado} data-estado={pedido.estado}>
                {ESTADOS[pedido.estado]}
              </span>
            </h1>
            <p className={comunes.subtitulo}>{formatearFecha(pedido.creadoEn)}</p>
          </div>
          <Link href="/panel/pedidos" className={comunes.botonVolver}>
            <IconoFlechaIzquierda />
            Volver a pedidos
          </Link>
        </div>

        <div className={estilos.diseno}>
          <div className={estilos.columna}>
            <section className={estilos.tarjeta} aria-labelledby="titulo-avance">
              <h2 id="titulo-avance">Avance</h2>
              <AccionesDelPedido
                id={pedido.id}
                siguiente={pedido.siguiente}
                puedeCancelar={pedido.sePuedeCancelar && sesion.rol === "Administrador"}
              />
            </section>

            <section className={estilos.tarjeta} aria-labelledby="titulo-productos">
              <h2 id="titulo-productos">Productos</h2>
              <div className={estilos.marco}>
                <table className={estilos.tabla}>
                  <thead>
                    <tr>
                      <th scope="col">Producto</th>
                      <th scope="col">Cantidad</th>
                      <th scope="col">Precio</th>
                      <th scope="col">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pedido.lineas.map((linea) => (
                      <tr key={linea.productoId}>
                        <td>{linea.nombre}</td>
                        <td>{linea.cantidad}</td>
                        <td>{formatearPrecio(linea.precio)}</td>
                        <td>{formatearPrecio(linea.subtotal)}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr>
                      <th scope="row" colSpan={3}>
                        Envío
                      </th>
                      <td>{formatearPrecio(pedido.costoDeEnvio)}</td>
                    </tr>
                    <tr>
                      <th scope="row" colSpan={3}>
                        Total
                      </th>
                      <td>{formatearPrecio(pedido.total)}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </section>
          </div>

          <div className={estilos.columna}>
            <section className={estilos.tarjeta} aria-labelledby="titulo-entrega">
              <h2 id="titulo-entrega">Entrega</h2>
              <dl className={estilos.datos}>
                <div>
                  <dt>{pedido.tienda ? "Se recoge en" : "Se entrega en"}</dt>
                  <dd>{pedido.tienda ?? pedido.direccion}</dd>
                </div>
                <div>
                  <dt>Recibe</dt>
                  <dd>{pedido.recibe}</dd>
                </div>
                <div>
                  <dt>Teléfono</dt>
                  <dd>{pedido.telefono}</dd>
                </div>
              </dl>
            </section>

            <section className={estilos.tarjeta} aria-labelledby="titulo-historial">
              <h2 id="titulo-historial">Historial</h2>
              <ol className={estilos.historial}>
                {pedido.cambios.map(({ estado, fecha, responsable }) => (
                  <li key={estado}>
                    <strong>{ESTADOS[estado]}</strong>
                    <span>{formatearFecha(fecha)}</span>
                    <span>{responsable ?? "El cliente, al pagar"}</span>
                  </li>
                ))}
              </ol>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
