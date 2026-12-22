import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { formatearFecha } from "../../fecha";
import { type Pagina, Paginacion } from "../../paginacion";
import { ESTADOS_DE_RECLAMO, MOTIVOS } from "../../reclamos";
import { consultar } from "../consultar";
import { Encabezado } from "../encabezado";
import comunes from "../panel.module.css";
import tablas from "../pedidos/pedidos.module.css";
import { exigirSesion } from "../sesion";
import type { ReclamoDelPanel } from "./reclamo";
import estilos from "./reclamos.module.css";

export const metadata: Metadata = { title: "Reclamos | Cemaco 322 PT" };

const FILTROS = [["", "Todos"], ...Object.entries(ESTADOS_DE_RECLAMO)];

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
              <p>{estado ? "No hay reclamos en este estado." : "Todavía no hay reclamos."}</p>
            </div>
          ) : (
            <div className={tablas.marco}>
              <table className={tablas.tabla}>
                <thead>
                  <tr>
                    <th scope="col">Reclamo</th>
                    <th scope="col">Fecha</th>
                    <th scope="col">Pedido</th>
                    <th scope="col">Recibe</th>
                    <th scope="col">Motivo</th>
                    <th scope="col">Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {reclamos.elementos.map((reclamo) => (
                    <tr key={reclamo.id}>
                      <td>
                        <Link href={`/panel/reclamos/${reclamo.id}`} prefetch={false}>
                          Reclamo {reclamo.numero}
                        </Link>
                      </td>
                      <td>{formatearFecha(reclamo.creadoEn)}</td>
                      <td>{reclamo.numeroDePedido}</td>
                      <td>{reclamo.recibe}</td>
                      <td>{MOTIVOS[reclamo.motivo]}</td>
                      <td>
                        <span className={estilos.estado} data-estado={reclamo.estado}>
                          {ESTADOS_DE_RECLAMO[reclamo.estado]}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {reclamos.paginas > 1 && (
            <div className={comunes.pieTabla}>
              <Paginacion numero={reclamos.numero} paginas={reclamos.paginas} consulta={filtro} />
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
