import type { Metadata } from "next";
import Link from "next/link";
import { formatearFecha } from "../../../fecha";
import { Paginacion } from "../../../paginacion";
import { ESTADOS_DE_RECLAMO, MOTIVOS } from "../../../reclamos";
import { Migas } from "../../migas";
import comunes from "../../tienda.module.css";
import { leerReclamos } from "../consultar-cuenta";
import estilos from "./reclamos.module.css";

export const metadata: Metadata = { title: "Mis reclamos | Cemaco 322 PT" };

function IconoReclamos() {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" fill="none" aria-hidden="true">
      <path
        d="M4 5.5h16v10.5h-8l-5 4v-4H4V5.5Zm8 2.8v3.8m0 2.1v.01"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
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

function IconoRespuesta() {
  return (
    <svg viewBox="0 0 18 18" width="16" height="16" fill="none" aria-hidden="true">
      <circle cx="9" cy="9" r="7.2" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M6 9.2 8.1 11.3 12.2 6.8"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default async function Page({ searchParams }: PageProps<"/cuenta/reclamos">) {
  const { pagina = "1" } = await searchParams;
  const reclamos = await leerReclamos(String(pagina));

  return (
    <main className={`${comunes.pagina} ${estilos.paginaReclamos}`}>
      <Migas
        pasos={[
          { texto: "Inicio", destino: "/" },
          { texto: "Mi cuenta", destino: "/cuenta" },
        ]}
        actual="Mis reclamos"
      />

      <header className={estilos.cabeceraLista}>
        <div className={estilos.identidadLista}>
          <span className={estilos.iconoCabecera} aria-hidden="true">
            <IconoReclamos />
          </span>
          <div className={estilos.textosCabecera}>
            <div className={estilos.filaTitulo}>
              <h1 className={estilos.tituloPagina}>Mis reclamos</h1>
              {reclamos.total > 0 && <span className={estilos.contador}>{reclamos.total}</span>}
            </div>
            <p className={estilos.subtitulo}>
              Revisa el estado de tus solicitudes y las respuestas de la tienda.
            </p>
          </div>
        </div>
        <div className={estilos.accionesCabecera}>
          <Link href="/cuenta" className={estilos.botonVolver}>
            Volver a mi cuenta
          </Link>
          <Link href="/cuenta/reclamos/nuevo" className={estilos.botonPrincipal}>
            Abrir un reclamo
          </Link>
        </div>
      </header>

      {reclamos.elementos.length === 0 ? (
        <section className={estilos.vacio} aria-label="Sin reclamos">
          <span className={estilos.iconoVacio} aria-hidden="true">
            <IconoReclamos />
          </span>
          <p className={estilos.mensajeVacio}>
            {reclamos.total === 0 ? "No has abierto reclamos." : "No hay reclamos en esta página."}
          </p>
          <p className={estilos.submensajeVacio}>
            {reclamos.total === 0
              ? "Si tuviste algún inconveniente con una compra, puedes crear uno desde el botón superior o desde tu pedido."
              : "Vuelve a una página anterior para revisar tus reclamos registrados."}
          </p>
          <Link href="/cuenta/pedidos" className={estilos.botonVolver}>
            Ver mis pedidos
          </Link>
        </section>
      ) : (
        <ul className={estilos.lista}>
          {reclamos.elementos.map((reclamo) => (
            <li key={reclamo.id} className={estilos.reclamo} data-estado={reclamo.estado}>
              <div className={estilos.cabecera}>
                <h2>Reclamo {reclamo.numero}</h2>
                <span className={estilos.estado} data-estado={reclamo.estado}>
                  <span className={estilos.puntoEstado} aria-hidden="true" />
                  {ESTADOS_DE_RECLAMO[reclamo.estado]}
                </span>
              </div>

              <div className={estilos.meta}>
                <Link
                  href={`/cuenta/pedidos/${reclamo.pedidoId}`}
                  prefetch={false}
                  className={estilos.enlacePedido}
                >
                  Pedido {reclamo.numeroDePedido}
                </Link>
                <span className={estilos.motivo}>{MOTIVOS[reclamo.motivo]}</span>
                <span className={estilos.fechaMeta}>
                  <IconoCalendario />
                  <span>{formatearFecha(reclamo.creadoEn)}</span>
                </span>
              </div>

              <div className={estilos.cajaMensaje}>
                <p className={estilos.texto}>{reclamo.descripcion}</p>
              </div>

              {reclamo.respuesta && reclamo.atendidoEn && (
                <div className={estilos.respuesta}>
                  <div className={estilos.cabeceraRespuesta}>
                    <span className={estilos.tituloRespuesta}>
                      <span className={estilos.iconoRespuesta} aria-hidden="true">
                        <IconoRespuesta />
                      </span>
                      <h3>Respuesta de la tienda</h3>
                    </span>
                    <span className={estilos.fechaRespuesta}>
                      {formatearFecha(reclamo.atendidoEn)}
                    </span>
                  </div>
                  <p className={estilos.texto}>{reclamo.respuesta}</p>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {reclamos.paginas > 1 && (
        <div className={estilos.zonaPaginacion}>
          <Paginacion numero={reclamos.numero} paginas={reclamos.paginas} />
        </div>
      )}
    </main>
  );
}
