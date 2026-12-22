import type { Metadata } from "next";
import Link from "next/link";
import { formatearFecha } from "../../../fecha";
import { ESTADOS_DE_RECLAMO, MOTIVOS } from "../../../reclamos";
import { consultar } from "../../consultar";
import { Encabezado } from "../../encabezado";
import { IconoFlechaIzquierda } from "../../iconos-panel";
import comunes from "../../panel.module.css";
import { exigirSesion } from "../../sesion";
import type { ReclamoDelPanel } from "../reclamo";
import estilos from "../reclamos.module.css";
import { AtenderReclamo } from "./atender-reclamo";

export const metadata: Metadata = { title: "Reclamo | Cemaco 322 PT" };

function IconoEtiqueta() {
  return (
    <svg viewBox="0 0 20 20" width="18" height="18" fill="none" aria-hidden="true">
      <path
        d="M3.5 10.2V4.5a1 1 0 0 1 1-1h5.7l6.4 6.4a1.4 1.4 0 0 1 0 2l-4.7 4.7a1.4 1.4 0 0 1-2 0l-6.4-6.4Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <circle cx="7.4" cy="7.4" r="1.1" fill="currentColor" />
    </svg>
  );
}

function IconoPedido() {
  return (
    <svg viewBox="0 0 20 20" width="18" height="18" fill="none" aria-hidden="true">
      <path
        d="M3.5 6.8 10 3.5l6.5 3.3v6.4L10 16.5l-6.5-3.3V6.8Zm0 0L10 10l6.5-3.2M10 10v6.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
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

function IconoVerificado() {
  return (
    <svg viewBox="0 0 20 20" width="18" height="18" fill="none" aria-hidden="true">
      <circle cx="10" cy="10" r="7.5" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M6.8 10.2 9 12.4l4.4-4.6"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default async function Page({ params }: PageProps<"/panel/reclamos/[id]">) {
  const { id } = await params;
  const [sesion, reclamo] = await Promise.all([
    exigirSesion(),
    consultar<ReclamoDelPanel>(`/reclamos/${encodeURIComponent(id)}`),
  ]);

  return (
    <div className={comunes.fondoPanel}>
      <Encabezado sesion={sesion} actual="reclamos" />
      <main className={comunes.contenido}>
        <nav aria-label="Ruta de navegación" className={comunes.migas}>
          <Link href="/panel/reclamos">Reclamos</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">Reclamo {reclamo.numero}</span>
        </nav>

        <div className={comunes.titulo}>
          <div>
            <h1 className={comunes.encabezadoPagina}>
              Reclamo {reclamo.numero}
              <span role="status" className={estilos.estado} data-estado={reclamo.estado}>
                <span className={estilos.puntoEstado} aria-hidden="true" />
                {ESTADOS_DE_RECLAMO[reclamo.estado]}
              </span>
            </h1>
            <p className={comunes.subtitulo}>
              {formatearFecha(reclamo.creadoEn)} · {MOTIVOS[reclamo.motivo]} · Pedido{" "}
              {reclamo.numeroDePedido}
            </p>
          </div>
          <Link href="/panel/reclamos" className={comunes.botonVolver}>
            <IconoFlechaIzquierda />
            Volver a reclamos
          </Link>
        </div>

        <div className={estilos.diseno}>
          <div className={estilos.columna}>
            <section
              className={`${estilos.tarjeta} ${estilos.tarjetaPrincipalReclamo}`}
              data-estado={reclamo.estado}
              aria-labelledby="titulo-que-paso"
            >
              <div className={estilos.cabeceraTarjeta}>
                <h2 id="titulo-que-paso">Qué contó el cliente</h2>
                <span className={estilos.motivo}>{MOTIVOS[reclamo.motivo]}</span>
              </div>
              <div className={estilos.cajaMensaje}>
                <p className={estilos.texto}>{reclamo.descripcion}</p>
              </div>
            </section>

            <section className={estilos.tarjeta} aria-labelledby="titulo-respuesta">
              <div className={estilos.cabeceraTarjeta}>
                <h2 id="titulo-respuesta">Respuesta</h2>
                {reclamo.estado === "Cerrado" && (
                  <span className={estilos.insigniaRespondido}>Enviada al cliente</span>
                )}
              </div>
              {reclamo.estado === "Cerrado" ? (
                <div className={estilos.cajaRespuestaCerrada}>
                  <p className={estilos.texto}>{reclamo.respuesta}</p>
                </div>
              ) : (
                <AtenderReclamo id={reclamo.id} abierto={reclamo.estado === "Abierto"} />
              )}
            </section>
          </div>

          <section className={estilos.tarjeta} aria-labelledby="titulo-datos">
            <h2 id="titulo-datos">Datos</h2>
            <dl className={estilos.datos}>
              <div className={estilos.dato}>
                <span className={estilos.iconoDato} aria-hidden="true">
                  <IconoEtiqueta />
                </span>
                <div className={estilos.cuerpoDato}>
                  <dt>Motivo</dt>
                  <dd>{MOTIVOS[reclamo.motivo]}</dd>
                </div>
              </div>
              <div className={estilos.dato}>
                <span className={estilos.iconoDato} aria-hidden="true">
                  <IconoPedido />
                </span>
                <div className={estilos.cuerpoDato}>
                  <dt>Pedido</dt>
                  <dd>
                    <Link
                      href={`/panel/pedidos/${reclamo.pedidoId}`}
                      prefetch={false}
                      className={estilos.enlacePedidoDetalle}
                    >
                      Pedido {reclamo.numeroDePedido}
                    </Link>
                  </dd>
                </div>
              </div>
              <div className={estilos.dato}>
                <span className={estilos.iconoDato} aria-hidden="true">
                  <IconoPersona />
                </span>
                <div className={estilos.cuerpoDato}>
                  <dt>Recibe</dt>
                  <dd>{reclamo.recibe}</dd>
                </div>
              </div>
              {reclamo.atendidoEn && (
                <div className={estilos.dato}>
                  <span className={estilos.iconoDato} aria-hidden="true">
                    <IconoVerificado />
                  </span>
                  <div className={estilos.cuerpoDato}>
                    <dt>{reclamo.estado === "Cerrado" ? "Lo cerró" : "Lo revisa"}</dt>
                    <dd>
                      {reclamo.responsable}, {formatearFecha(reclamo.atendidoEn)}
                    </dd>
                  </div>
                </div>
              )}
            </dl>
          </section>
        </div>
      </main>
    </div>
  );
}
