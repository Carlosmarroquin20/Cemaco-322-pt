import type { Metadata } from "next";
import Link from "next/link";
import { formatearFecha } from "../../../../fecha";
import { ESTADOS } from "../../../../pedidos";
import { formatearPrecio } from "../../../../precio";
import { Migas } from "../../../migas";
import comunes from "../../../tienda.module.css";
import { leerPedido } from "../../consultar-cuenta";
import { ActualizarSolo } from "./actualizar-solo";
import estilos from "./pedido.module.css";

export const metadata: Metadata = { title: "Tu pedido | Cemaco 322 PT" };

function IconoConfirmado() {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" fill="none" aria-hidden="true">
      <path
        d="M5.5 12.5 9.8 16.8 18.5 7.5"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IconoCancelado() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" aria-hidden="true">
      <path
        d="M7 7l10 10M17 7 7 17"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

function IconoPasoHecho() {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" fill="none" aria-hidden="true">
      <path
        d="M3.5 8.3 6.5 11.3 12.5 4.8"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IconoPasoCancelado() {
  return (
    <svg viewBox="0 0 16 16" width="13" height="13" fill="none" aria-hidden="true">
      <path
        d="M4.5 4.5 11.5 11.5M11.5 4.5l-7 7"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function IconoCalendario() {
  return (
    <svg viewBox="0 0 20 20" width="18" height="18" fill="none" aria-hidden="true">
      <rect x="3" y="4.5" width="14" height="12.5" rx="2" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M3 8.5h14M6.5 2.8v3.2M13.5 2.8v3.2"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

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

function IconoTarjeta() {
  return (
    <svg viewBox="0 0 20 20" width="18" height="18" fill="none" aria-hidden="true">
      <rect x="2.5" y="4.5" width="15" height="11" rx="2" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M2.5 8.2h15M5.5 12.2h4"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default async function Page({ params }: PageProps<"/cuenta/pedidos/[id]">) {
  const pedido = await leerPedido((await params).id);
  const cancelado = pedido.estado === "Cancelado";
  const enCurso = pedido.pasos.some((paso) => !paso.fecha);

  return (
    <main className={`${comunes.pagina} ${estilos.paginaPedido}`}>
      <Migas
        pasos={[
          { texto: "Inicio", destino: "/" },
          { texto: "Mi cuenta", destino: "/cuenta" },
          { texto: "Mis pedidos", destino: "/cuenta/pedidos" },
        ]}
        actual={`Pedido ${pedido.numero}`}
      />

      <header className={estilos.cabeceraPedido} data-estado={pedido.estado}>
        <div className={estilos.resumenCabecera}>
          <span
            className={cancelado ? estilos.insigniaCancelado : estilos.insigniaOk}
            aria-hidden="true"
          >
            {cancelado ? <IconoCancelado /> : <IconoConfirmado />}
          </span>
          <div className={estilos.textosCabecera}>
            <div className={estilos.filaTitulo}>
              <h1 className={estilos.tituloPedido}>Pedido {pedido.numero}</h1>
              <span role="status" className={estilos.estadoPagado} data-estado={pedido.estado}>
                <span className={estilos.puntoActivo} aria-hidden="true" />
                {ESTADOS[pedido.estado]}
              </span>
            </div>
            <p className={estilos.mensajeGracias}>
              {cancelado
                ? "Cancelamos este pedido y devolvimos el dinero a tu Tarjeta Cemaco Demo."
                : "Recibimos tu pago. Gracias por tu compra."}
            </p>
          </div>
        </div>

        <div className={estilos.totalCabecera} data-cancelado={cancelado ? "" : undefined}>
          <span className={estilos.etiquetaTotalCabecera}>
            {cancelado ? "Total devuelto" : "Total pagado"}
          </span>
          <strong className={estilos.montoTotalCabecera}>{formatearPrecio(pedido.total)}</strong>
        </div>
      </header>

      <section aria-labelledby="titulo-avance-pedido" className={estilos.tarjetaAvance}>
        <div className={estilos.cabeceraAvance}>
          <h2 id="titulo-avance-pedido" className={estilos.tituloSeccion}>
            Avance
          </h2>
          {enCurso && (
            <span className={estilos.indicadorEnVivo}>
              <span className={estilos.puntoEnVivo} aria-hidden="true" />
              Actualización automática
            </span>
          )}
        </div>
        <ol className={estilos.pasos} data-cancelado={cancelado ? "" : undefined}>
          {pedido.pasos.map(({ estado, fecha }, indice) => {
            const actual = estado === pedido.estado;
            const esCancelado = estado === "Cancelado";
            return (
              <li
                key={estado}
                className={estilos.paso}
                data-hecho={fecha ? "" : undefined}
                data-estado={estado}
                aria-current={actual ? "step" : undefined}
              >
                <span className={estilos.marcadorPaso} aria-hidden="true">
                  {esCancelado ? <IconoPasoCancelado /> : fecha ? <IconoPasoHecho /> : indice + 1}
                </span>
                <div className={estilos.cuerpoPaso}>
                  <strong>{ESTADOS[estado]}</strong>
                  <span>{fecha ? formatearFecha(fecha) : "Pendiente"}</span>
                </div>
              </li>
            );
          })}
        </ol>
        {enCurso && <ActualizarSolo />}
      </section>

      <div className={estilos.contenidoPedido}>
        <section aria-labelledby="titulo-productos-pedido" className={estilos.tarjetaProductos}>
          <div className={estilos.cabeceraTarjeta}>
            <h2 id="titulo-productos-pedido" className={estilos.tituloSeccion}>
              Productos del pedido
            </h2>
            <span className={estilos.contadorLineas}>
              {pedido.lineas.length} {pedido.lineas.length === 1 ? "artículo" : "artículos"}
            </span>
          </div>

          <div className={estilos.cabeceraTabla} aria-hidden="true">
            <span>Producto</span>
            <span className={estilos.colCentrada}>Precio</span>
            <span className={estilos.colDerecha}>Subtotal</span>
          </div>

          <ul className={estilos.lineas}>
            {pedido.lineas.map(({ productoId, nombre, precio, cantidad, subtotal }) => (
              <li key={productoId} className={estilos.linea}>
                <div className={estilos.producto}>
                  <span className={estilos.cantidadInsignia}>{cantidad} ×</span>
                  <div className={estilos.nombreBloque}>
                    <span className={estilos.nombre}>{nombre}</span>
                    <span className={estilos.precioMovil}>{formatearPrecio(precio)} c/u</span>
                  </div>
                </div>
                <span className={estilos.precio}>{formatearPrecio(precio)}</span>
                <strong className={estilos.subtotal}>{formatearPrecio(subtotal)}</strong>
              </li>
            ))}
          </ul>

          <div className={estilos.totales}>
            <div className={estilos.filaTotal}>
              <span className={estilos.etiquetaEnvio}>
                Envío ({pedido.tienda ? "recoger en tienda" : "a domicilio"})
                {pedido.costoDeEnvio === 0 && (
                  <span className={estilos.etiquetaGratis}>Gratis</span>
                )}
              </span>
              <span>{formatearPrecio(pedido.costoDeEnvio)}</span>
            </div>
            <div className={estilos.filaTotalFinal}>
              <strong>Total</strong>
              <strong>{formatearPrecio(pedido.total)}</strong>
            </div>
          </div>
        </section>

        <aside aria-labelledby="titulo-datos-pedido" className={estilos.columnaDatos}>
          <section className={estilos.tarjetaDatos}>
            <h2 id="titulo-datos-pedido" className={estilos.tituloSeccion}>
              Entrega y pago
            </h2>

            <dl className={estilos.datos}>
              <div className={estilos.dato}>
                <span className={estilos.iconoDato} aria-hidden="true">
                  <IconoCalendario />
                </span>
                <div className={estilos.cuerpoDato}>
                  <dt>Fecha</dt>
                  <dd>{formatearFecha(pedido.creadoEn)}</dd>
                </div>
              </div>

              <div className={estilos.dato}>
                <span className={estilos.iconoDato} aria-hidden="true">
                  <IconoUbicacion />
                </span>
                <div className={estilos.cuerpoDato}>
                  <dt>{pedido.tienda ? "Recoger en" : "Entregar en"}</dt>
                  <dd>{pedido.tienda ?? pedido.direccion}</dd>
                </div>
              </div>

              <div className={estilos.dato}>
                <span className={estilos.iconoDato} aria-hidden="true">
                  <IconoPersona />
                </span>
                <div className={estilos.cuerpoDato}>
                  <dt>Recibe</dt>
                  <dd>
                    {pedido.recibe}, {pedido.telefono}
                  </dd>
                </div>
              </div>

              <div className={estilos.dato}>
                <span className={estilos.iconoDato} aria-hidden="true">
                  <IconoTarjeta />
                </span>
                <div className={estilos.cuerpoDato}>
                  <dt>Pagado con</dt>
                  <dd>Tarjeta Cemaco Demo terminada en {pedido.ultimosCuatro}</dd>
                </div>
              </div>
            </dl>
          </section>

          <p className={estilos.notaDemo}>
            Compra realizada en esta tienda de demostración con tu Tarjeta Cemaco Demo (sin valor
            monetario real).
          </p>
        </aside>
      </div>

      <div className={estilos.acciones}>
        <Link href="/productos" className={estilos.botonPrincipal}>
          Seguir comprando
        </Link>
        <Link href="/cuenta/pedidos" className={estilos.botonSecundario}>
          Ver mis pedidos
        </Link>
        <Link
          href={`/cuenta/reclamos/nuevo?pedido=${pedido.id}`}
          prefetch={false}
          className={estilos.botonSecundario}
        >
          Tengo un problema con este pedido
        </Link>
      </div>
    </main>
  );
}
