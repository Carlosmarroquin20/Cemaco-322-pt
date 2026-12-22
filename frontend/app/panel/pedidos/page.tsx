import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { formatearFecha } from "../../fecha";
import { type Pagina, Paginacion } from "../../paginacion";
import { ESTADOS, type PedidoEnLista } from "../../pedidos";
import { formatearPrecio } from "../../precio";
import { consultar } from "../consultar";
import { Encabezado } from "../encabezado";
import comunes from "../panel.module.css";
import { exigirSesion } from "../sesion";
import estilos from "./pedidos.module.css";

export const metadata: Metadata = { title: "Pedidos | Cemaco 322 PT" };

const FILTROS = [["", "Todos"], ...Object.entries(ESTADOS)];

export default async function Page({ searchParams }: PageProps<"/panel/pedidos">) {
  const { pagina = "1", estado = "" } = await searchParams;
  const filtro: Record<string, string> = estado ? { estado: String(estado) } : {};
  const armarConsulta = (numero: string) => new URLSearchParams({ ...filtro, pagina: numero });

  const [sesion, pedidos] = await Promise.all([
    exigirSesion(),
    consultar<Pagina<PedidoEnLista>>(`/pedidos?${armarConsulta(String(pagina))}`),
  ]);

  // Pasa al avanzar el único pedido de la última página de un filtro.
  if (pedidos.numero > 1 && pedidos.numero > pedidos.paginas)
    redirect(`/panel/pedidos?${armarConsulta(String(Math.max(1, pedidos.paginas)))}`);

  return (
    <div className={comunes.fondoPanel}>
      <Encabezado sesion={sesion} actual="pedidos" />
      <main className={comunes.contenido}>
        <div className={comunes.titulo}>
          <div>
            <h1 className={comunes.encabezadoPagina}>
              Pedidos <span className={comunes.contador}>{pedidos.total}</span>
            </h1>
            <p className={comunes.subtitulo}>Revisa las compras y avanza su preparación</p>
          </div>
        </div>

        <section className={comunes.tarjetaPrincipal} aria-label="Listado de pedidos">
          <div className={comunes.barraHerramientas}>
            <nav aria-label="Filtrar pedidos" className={comunes.filtros}>
              {FILTROS.map(([valor, etiqueta]) => {
                const activo = estado === valor;
                return (
                  <Link
                    key={etiqueta}
                    href={valor ? `/panel/pedidos?estado=${valor}` : "/panel/pedidos"}
                    aria-current={activo ? "page" : undefined}
                    className={activo ? comunes.filtroActivo : comunes.filtro}
                  >
                    {etiqueta}
                  </Link>
                );
              })}
            </nav>
          </div>

          {pedidos.total === 0 ? (
            <div className={comunes.vacio}>
              <p>{estado ? "No hay pedidos en este estado." : "Todavía no hay pedidos."}</p>
            </div>
          ) : (
            <div className={estilos.marco}>
              <table className={estilos.tabla}>
                <thead>
                  <tr>
                    <th scope="col">Pedido</th>
                    <th scope="col">Fecha</th>
                    <th scope="col">Recibe</th>
                    <th scope="col">Entrega</th>
                    <th scope="col">Total</th>
                    <th scope="col">Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {pedidos.elementos.map((pedido) => (
                    <tr key={pedido.id}>
                      <td>
                        <Link href={`/panel/pedidos/${pedido.id}`} prefetch={false}>
                          Pedido {pedido.numero}
                        </Link>
                      </td>
                      <td>{formatearFecha(pedido.creadoEn)}</td>
                      <td>{pedido.recibe}</td>
                      <td>{pedido.tienda ?? "A domicilio"}</td>
                      <td>{formatearPrecio(pedido.total)}</td>
                      <td>
                        <span className={estilos.estado} data-estado={pedido.estado}>
                          {ESTADOS[pedido.estado]}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {pedidos.paginas > 1 && (
            <div className={comunes.pieTabla}>
              <Paginacion numero={pedidos.numero} paginas={pedidos.paginas} consulta={filtro} />
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
