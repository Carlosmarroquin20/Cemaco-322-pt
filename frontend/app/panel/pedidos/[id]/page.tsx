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

function IconoUbicacion() {
  return (
    <svg viewBox="0 0 20 20" width="18" height="18" fill="none" aria-hidden="true">
      <path
        d="M10 17s5.5-4.4 5.5-8.5a5.5 5.5 0 1 0-11 0C4.5 12.6 10 17 10 17Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <circle cx="10" cy="8.5" r="2" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

function IconoPersona() {
  return (
    <svg viewBox="0 0 20 20" width="18" height="18" fill="none" aria-hidden="true">
      <circle cx="10" cy="6.8" r="3.2" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M4 16.5c.7-2.9 3-4.5 6-4.5s5.3 1.6 6 4.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

function IconoTelefono() {
  return (
    <svg viewBox="0 0 20 20" width="18" height="18" fill="none" aria-hidden="true">
      <path
        d="M4.6 3.5h2.8l1.2 3.2-1.7 1.3a9.2 9.2 0 0 0 5.1 5.1l1.3-1.7 3.2 1.2v2.8a1.5 1.5 0 0 1-1.6 1.5A12.5 12.5 0 0 1 3.1 5.1 1.5 1.5 0 0 1 4.6 3.5Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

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
                <span className={estilos.puntoEstado} aria-hidden="true" />
                {ESTADOS[pedido.estado]}
              </span>
            </h1>
            <p className={comunes.subtitulo}>
              {formatearFecha(pedido.creadoEn)} ·{" "}
              {pedido.tienda ? "Retiro en tienda" : "Envío a domicilio"} ·{" "}
              <strong className={estilos.totalSubtitulo}>{formatearPrecio(pedido.total)}</strong>
            </p>
          </div>
          <Link href="/panel/pedidos" className={comunes.botonVolver}>
            <IconoFlechaIzquierda />
            Volver a pedidos
          </Link>
        </div>

        <div className={estilos.diseno}>
          <div className={estilos.columna}>
            <section
              className={`${estilos.tarjeta} ${estilos.tarjetaAvance}`}
              data-estado={pedido.estado}
              aria-labelledby="titulo-avance"
            >
              <div className={estilos.cabeceraTarjeta}>
                <h2 id="titulo-avance">Avance</h2>
                <span className={estilos.subtituloTarjeta}>
                  {pedido.siguiente
                    ? "Confirma el siguiente paso de la preparación"
                    : "Sin acciones pendientes"}
                </span>
              </div>
              <AccionesDelPedido
                id={pedido.id}
                siguiente={pedido.siguiente}
                puedeCancelar={pedido.sePuedeCancelar && sesion.rol === "Administrador"}
              />
            </section>

            <section className={estilos.tarjeta} aria-labelledby="titulo-productos">
              <div className={estilos.cabeceraTarjeta}>
                <h2 id="titulo-productos">Productos</h2>
                <span className={estilos.contadorLineas}>
                  {pedido.lineas.length} {pedido.lineas.length === 1 ? "artículo" : "artículos"}
                </span>
              </div>
              <div className={estilos.marco}>
                <table className={estilos.tablaDetalle}>
                  <thead>
                    <tr>
                      <th scope="col">Producto</th>
                      <th scope="col" className={estilos.colCentrada}>
                        Cantidad
                      </th>
                      <th scope="col" className={estilos.colDerecha}>
                        Precio
                      </th>
                      <th scope="col" className={estilos.colDerecha}>
                        Subtotal
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {pedido.lineas.map((linea) => (
                      <tr key={linea.productoId}>
                        <td className={estilos.nombreLinea}>{linea.nombre}</td>
                        <td className={estilos.colCentrada}>
                          <span className={estilos.cantidadInsignia}>{linea.cantidad}</span>
                        </td>
                        <td className={estilos.colNumero}>{formatearPrecio(linea.precio)}</td>
                        <td className={estilos.colNumeroFuerte}>
                          {formatearPrecio(linea.subtotal)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className={estilos.filaEnvio}>
                      <th scope="row" colSpan={3}>
                        <span>Envío</span>
                        {pedido.costoDeEnvio === 0 && (
                          <span className={estilos.etiquetaGratis}>Gratis</span>
                        )}
                      </th>
                      <td className={estilos.colNumero}>{formatearPrecio(pedido.costoDeEnvio)}</td>
                    </tr>
                    <tr className={estilos.filaTotal}>
                      <th scope="row" colSpan={3}>
                        Total
                      </th>
                      <td className={estilos.montoTotal}>{formatearPrecio(pedido.total)}</td>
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
                <div className={estilos.dato}>
                  <span className={estilos.iconoDato} aria-hidden="true">
                    <IconoUbicacion />
                  </span>
                  <div className={estilos.cuerpoDato}>
                    <dt>{pedido.tienda ? "Se recoge en" : "Se entrega en"}</dt>
                    <dd>{pedido.tienda ?? pedido.direccion}</dd>
                  </div>
                </div>
                <div className={estilos.dato}>
                  <span className={estilos.iconoDato} aria-hidden="true">
                    <IconoPersona />
                  </span>
                  <div className={estilos.cuerpoDato}>
                    <dt>Recibe</dt>
                    <dd>{pedido.recibe}</dd>
                  </div>
                </div>
                <div className={estilos.dato}>
                  <span className={estilos.iconoDato} aria-hidden="true">
                    <IconoTelefono />
                  </span>
                  <div className={estilos.cuerpoDato}>
                    <dt>Teléfono</dt>
                    <dd className={estilos.telefono}>{pedido.telefono}</dd>
                  </div>
                </div>
              </dl>
            </section>

            <section className={estilos.tarjeta} aria-labelledby="titulo-historial">
              <div className={estilos.cabeceraTarjeta}>
                <h2 id="titulo-historial">Historial</h2>
                <span className={estilos.contadorLineas}>
                  {pedido.cambios.length} {pedido.cambios.length === 1 ? "evento" : "eventos"}
                </span>
              </div>
              <ol className={estilos.historial}>
                {pedido.cambios.map(({ estado, fecha, responsable }) => (
                  <li key={estado} className={estilos.hito} data-estado={estado}>
                    <span className={estilos.puntoHito} aria-hidden="true" />
                    <div className={estilos.cuerpoHito}>
                      <strong className={estilos.tituloHito}>{ESTADOS[estado]}</strong>
                      <span className={estilos.fechaHito}>{formatearFecha(fecha)}</span>
                      <span className={estilos.responsableHito}>
                        {responsable ?? "El cliente, al pagar"}
                      </span>
                    </div>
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
