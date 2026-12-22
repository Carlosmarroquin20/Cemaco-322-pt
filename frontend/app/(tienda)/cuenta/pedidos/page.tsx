import type { Metadata } from "next";
import Link from "next/link";
import { formatearFecha } from "../../../fecha";
import { Paginacion } from "../../../paginacion";
import { ESTADOS } from "../../../pedidos";
import { formatearPrecio } from "../../../precio";
import { Migas } from "../../migas";
import comunes from "../../tienda.module.css";
import { leerPedidos } from "../consultar-cuenta";
import estilos from "./pedidos.module.css";

export const metadata: Metadata = { title: "Mis pedidos | Cemaco 322 PT" };

function IconoPedidos() {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" fill="none" aria-hidden="true">
      <path
        d="M4 8.2 12 4l8 4.2v7.6L12 20l-8-4.2V8.2Zm0 0 8 4.1 8-4.1M12 12.3V20"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IconoCalendario() {
  return (
    <svg viewBox="0 0 18 18" width="15" height="15" fill="none" aria-hidden="true">
      <rect
        x="2.6"
        y="4"
        width="12.8"
        height="11.2"
        rx="1.8"
        stroke="currentColor"
        strokeWidth="1.4"
      />
      <path
        d="M2.6 7.6h12.8M6 2.5v2.8M12 2.5v2.8"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

function IconoEnvio() {
  return (
    <svg viewBox="0 0 18 18" width="15" height="15" fill="none" aria-hidden="true">
      <path
        d="M1.8 4.2h8.8v7.6H1.8V4.2Zm8.8 2.4h3l2.6 2.6v2.6h-5.6V6.6Z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <circle cx="5.2" cy="13.2" r="1.4" stroke="currentColor" strokeWidth="1.4" />
      <circle cx="13.2" cy="13.2" r="1.4" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

function IconoTienda() {
  return (
    <svg viewBox="0 0 18 18" width="15" height="15" fill="none" aria-hidden="true">
      <path
        d="M2.6 7.4V15h12.8V7.4M1.8 7.4 3.2 3h11.6l1.4 4.4a2.1 2.1 0 0 1-4.1.2 2.1 2.1 0 0 1-4.2 0 2.1 2.1 0 0 1-4.2 0 2.1 2.1 0 0 1-1.9-.2Z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path
        d="M7.2 15v-3.8h3.6V15"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IconoFlechaDerecha() {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" fill="none" aria-hidden="true">
      <path
        d="M3.5 8h9m0 0L9 4.5M12.5 8 9 11.5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default async function Page({ searchParams }: PageProps<"/cuenta/pedidos">) {
  const { pagina = "1" } = await searchParams;
  const pedidos = await leerPedidos(String(pagina));

  return (
    <main className={`${comunes.pagina} ${estilos.paginaPedidos}`}>
      <Migas
        pasos={[
          { texto: "Inicio", destino: "/" },
          { texto: "Mi cuenta", destino: "/cuenta" },
        ]}
        actual="Mis pedidos"
      />

      <header className={estilos.cabeceraLista}>
        <div className={estilos.identidadLista}>
          <span className={estilos.iconoCabecera} aria-hidden="true">
            <IconoPedidos />
          </span>
          <div className={estilos.textosCabecera}>
            <div className={estilos.filaTitulo}>
              <h1 className={estilos.tituloPagina}>Mis pedidos</h1>
              {pedidos.total > 0 && <span className={estilos.contador}>{pedidos.total}</span>}
            </div>
            <p className={estilos.subtitulo}>
              Consulta tus compras recientes y sigue el avance de cada entrega.
            </p>
          </div>
        </div>
        <Link href="/cuenta" className={estilos.botonVolver}>
          Volver a mi cuenta
        </Link>
      </header>

      {pedidos.elementos.length === 0 ? (
        <section className={estilos.vacio} aria-label="Sin pedidos">
          <span className={estilos.iconoVacio} aria-hidden="true">
            <IconoPedidos />
          </span>
          <p className={estilos.mensajeVacio}>
            {pedidos.total === 0 ? "Todavía no has comprado." : "No hay pedidos en esta página."}
          </p>
          <p className={estilos.submensajeVacio}>
            {pedidos.total === 0
              ? "Explora los productos de cocina y mesa disponibles para hacer tu primer pedido."
              : "Vuelve a una página anterior o sigue explorando nuestro catálogo."}
          </p>
          <Link href="/productos" className={estilos.botonPrincipal}>
            Ver productos
          </Link>
        </section>
      ) : (
        <ul className={estilos.lista}>
          {pedidos.elementos.map((pedido) => (
            <li key={pedido.id} className={estilos.pedido} data-estado={pedido.estado}>
              <div className={estilos.bloqueInfo}>
                <div className={estilos.filaSuperior}>
                  <Link
                    href={`/cuenta/pedidos/${pedido.id}`}
                    prefetch={false}
                    className={estilos.enlacePedido}
                  >
                    Pedido {pedido.numero}
                  </Link>
                  <span className={estilos.estado} data-estado={pedido.estado}>
                    <span className={estilos.puntoEstado} aria-hidden="true" />
                    {ESTADOS[pedido.estado]}
                  </span>
                </div>

                <div className={estilos.meta}>
                  <span className={estilos.itemMeta}>
                    <IconoCalendario />
                    <span>{formatearFecha(pedido.creadoEn)}</span>
                  </span>
                  <span className={estilos.separador} aria-hidden="true">
                    ·
                  </span>
                  <span className={estilos.itemMeta}>
                    {pedido.tienda ? <IconoTienda /> : <IconoEnvio />}
                    <span>{pedido.tienda ?? "A domicilio"}</span>
                  </span>
                </div>
              </div>

              <div className={estilos.bloqueResumen}>
                <div className={estilos.bloqueTotal}>
                  <span className={estilos.etiquetaTotal}>
                    {pedido.estado === "Cancelado" ? "Devuelto" : "Total"}
                  </span>
                  <strong className={estilos.montoTotal}>{formatearPrecio(pedido.total)}</strong>
                </div>

                <Link
                  href={`/cuenta/pedidos/${pedido.id}`}
                  prefetch={false}
                  aria-label={`Ver seguimiento del Pedido ${pedido.numero}`}
                  className={estilos.botonSeguimiento}
                >
                  <span>Ver detalle</span>
                  <IconoFlechaDerecha />
                </Link>
              </div>
            </li>
          ))}
        </ul>
      )}

      {pedidos.paginas > 1 && (
        <div className={estilos.zonaPaginacion}>
          <Paginacion numero={pedidos.numero} paginas={pedidos.paginas} />
        </div>
      )}
    </main>
  );
}
