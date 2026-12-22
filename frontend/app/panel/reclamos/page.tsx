import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { formatearFecha } from "../../fecha";
import { type Pagina, Paginacion } from "../../paginacion";
import { ESTADOS_DE_RECLAMO, MOTIVOS } from "../../reclamos";
import { consultar } from "../consultar";
import { Encabezado } from "../encabezado";
import comunes from "../panel.module.css";
import { exigirSesion } from "../sesion";
import type { ReclamoDelPanel } from "./reclamo";
import estilos from "./reclamos.module.css";

export const metadata: Metadata = { title: "Reclamos | Cemaco 322 PT" };

const FILTROS = [["", "Todos"], ...Object.entries(ESTADOS_DE_RECLAMO)];
const POR_PAGINA = 20;

function IconoSinReclamos() {
  return (
    <svg viewBox="0 0 24 24" width="30" height="30" fill="none" aria-hidden="true">
      <path
        d="M4 5.5h16v10.5h-8l-5 4v-4H4V5.5Zm8 2.8v3.8m0 2.1v.01"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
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

export default async function Page({ searchParams }: PageProps<"/panel/reclamos">) {
  const { pagina = "1", estado = "" } = await searchParams;
  const filtro: Record<string, string> = estado ? { estado: String(estado) } : {};
  const armarConsulta = (numero: string) => new URLSearchParams({ ...filtro, pagina: numero });

  const [sesion, reclamos] = await Promise.all([
    exigirSesion(),
    consultar<Pagina<ReclamoDelPanel>>(`/reclamos?${armarConsulta(String(pagina))}`),
  ]);

  // Pasa al atender el único reclamo de la última página de un filtro.
  if (reclamos.numero > 1 && reclamos.numero > reclamos.paginas)
    redirect(`/panel/reclamos?${armarConsulta(String(Math.max(1, reclamos.paginas)))}`);

  const desde = (reclamos.numero - 1) * POR_PAGINA + 1;
  const hasta = desde + reclamos.elementos.length - 1;

  return (
    <div className={comunes.fondoPanel}>
      <Encabezado sesion={sesion} actual="reclamos" />
      <main className={comunes.contenido}>
        <div className={comunes.titulo}>
          <div>
            <h1 className={comunes.encabezadoPagina}>
              Reclamos <span className={comunes.contador}>{reclamos.total}</span>
            </h1>
            <p className={comunes.subtitulo}>Revisa los problemas de los clientes y respóndeles</p>
          </div>
        </div>

        <section className={comunes.tarjetaPrincipal} aria-label="Listado de reclamos">
          <div className={comunes.barraHerramientas}>
            <nav aria-label="Filtrar reclamos" className={comunes.filtros}>
              {FILTROS.map(([valor, etiqueta]) => {
                const activo = estado === valor;
                return (
                  <Link
                    key={etiqueta}
                    href={valor ? `/panel/reclamos?estado=${valor}` : "/panel/reclamos"}
                    aria-current={activo ? "page" : undefined}
                    className={activo ? comunes.filtroActivo : comunes.filtro}
                  >
                    {etiqueta}
                  </Link>
                );
              })}
            </nav>
          </div>

          {reclamos.total === 0 ? (
            <div className={comunes.vacio}>
              <span className={estilos.iconoVacio} aria-hidden="true">
                <IconoSinReclamos />
              </span>
              <p>{estado ? "No hay reclamos en este estado." : "Todavía no hay reclamos."}</p>
              {estado && (
                <Link href="/panel/reclamos" className={comunes.enlaceReiniciar}>
                  Ver todos los reclamos
                </Link>
              )}
            </div>
          ) : (
            <div className={estilos.marco}>
              <table className={estilos.tabla}>
                <thead>
                  <tr>
                    <th scope="col">Reclamo</th>
                    <th scope="col">Fecha</th>
                    <th scope="col">Pedido</th>
                    <th scope="col">Recibe</th>
                    <th scope="col">Motivo</th>
                    <th scope="col">Estado</th>
                    <th scope="col" className={estilos.colDerecha}>
                      Acción
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {reclamos.elementos.map((reclamo) => (
                    <tr key={reclamo.id}>
                      <td className={estilos.celdaReclamo}>
                        <Link
                          href={`/panel/reclamos/${reclamo.id}`}
                          prefetch={false}
                          className={estilos.enlaceReclamo}
                        >
                          Reclamo {reclamo.numero}
                        </Link>
                      </td>
                      <td data-titulo="Fecha" className={estilos.celdaFecha}>
                        {formatearFecha(reclamo.creadoEn)}
                      </td>
                      <td data-titulo="Pedido" className={estilos.celdaPedido}>
                        <span className={estilos.numeroPedido}>#{reclamo.numeroDePedido}</span>
                      </td>
                      <td data-titulo="Recibe" className={estilos.celdaRecibe}>
                        {reclamo.recibe}
                      </td>
                      <td data-titulo="Motivo">
                        <span className={estilos.motivo}>{MOTIVOS[reclamo.motivo]}</span>
                      </td>
                      <td className={estilos.celdaEstado}>
                        <span className={estilos.estado} data-estado={reclamo.estado}>
                          <span className={estilos.puntoEstado} aria-hidden="true" />
                          {ESTADOS_DE_RECLAMO[reclamo.estado]}
                        </span>
                      </td>
                      <td className={estilos.celdaAccion}>
                        <Link
                          href={`/panel/reclamos/${reclamo.id}`}
                          prefetch={false}
                          aria-label={`Ver detalle del Reclamo ${reclamo.numero}`}
                          className={estilos.verDetalle}
                        >
                          <span>{reclamo.estado === "Cerrado" ? "Ver detalle" : "Atender"}</span>
                          <IconoFlechaDerecha />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {reclamos.total > 0 && (
            <div className={comunes.pieTabla}>
              <p className={comunes.conteoMostrado}>
                Mostrando {desde}–{hasta} de {reclamos.total}{" "}
                {reclamos.total === 1 ? "reclamo" : "reclamos"}
              </p>
              {reclamos.paginas > 1 && (
                <div className={comunes.zonaPaginacion}>
                  <Paginacion
                    numero={reclamos.numero}
                    paginas={reclamos.paginas}
                    consulta={filtro}
                  />
                </div>
              )}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
