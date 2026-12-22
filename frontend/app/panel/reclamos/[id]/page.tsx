import type { Metadata } from "next";
import Link from "next/link";
import { formatearFecha } from "../../../fecha";
import { ESTADOS_DE_RECLAMO, MOTIVOS } from "../../../reclamos";
import { consultar } from "../../consultar";
import { Encabezado } from "../../encabezado";
import { IconoFlechaIzquierda } from "../../iconos-panel";
import comunes from "../../panel.module.css";
import tarjetas from "../../pedidos/pedidos.module.css";
import { exigirSesion } from "../../sesion";
import type { ReclamoDelPanel } from "../reclamo";
import estilos from "../reclamos.module.css";
import { AtenderReclamo } from "./atender-reclamo";

export const metadata: Metadata = { title: "Reclamo | Cemaco 322 PT" };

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
                {ESTADOS_DE_RECLAMO[reclamo.estado]}
              </span>
            </h1>
            <p className={comunes.subtitulo}>{formatearFecha(reclamo.creadoEn)}</p>
          </div>
          <Link href="/panel/reclamos" className={comunes.botonVolver}>
            <IconoFlechaIzquierda />
            Volver a reclamos
          </Link>
        </div>

        <div className={tarjetas.diseno}>
          <div className={tarjetas.columna}>
            <section className={tarjetas.tarjeta} aria-labelledby="titulo-que-paso">
              <h2 id="titulo-que-paso">Qué contó el cliente</h2>
              <p className={estilos.texto}>{reclamo.descripcion}</p>
            </section>

            <section className={tarjetas.tarjeta} aria-labelledby="titulo-respuesta">
              <h2 id="titulo-respuesta">Respuesta</h2>
              {reclamo.estado === "Cerrado" ? (
                <p className={estilos.texto}>{reclamo.respuesta}</p>
              ) : (
                <AtenderReclamo id={reclamo.id} abierto={reclamo.estado === "Abierto"} />
              )}
            </section>
          </div>

          <section className={tarjetas.tarjeta} aria-labelledby="titulo-datos">
            <h2 id="titulo-datos">Datos</h2>
            <dl className={tarjetas.datos}>
              <div>
                <dt>Motivo</dt>
                <dd>{MOTIVOS[reclamo.motivo]}</dd>
              </div>
              <div>
                <dt>Pedido</dt>
                <dd>
                  <Link href={`/panel/pedidos/${reclamo.pedidoId}`} prefetch={false}>
                    Pedido {reclamo.numeroDePedido}
                  </Link>
                </dd>
              </div>
              <div>
                <dt>Recibe</dt>
                <dd>{reclamo.recibe}</dd>
              </div>
              {reclamo.atendidoEn && (
                <div>
                  <dt>{reclamo.estado === "Cerrado" ? "Lo cerró" : "Lo revisa"}</dt>
                  <dd>
                    {reclamo.responsable}, {formatearFecha(reclamo.atendidoEn)}
                  </dd>
                </div>
              )}
            </dl>
          </section>
        </div>
      </main>
    </div>
  );
}
