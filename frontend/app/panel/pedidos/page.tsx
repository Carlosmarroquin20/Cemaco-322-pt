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
const POR_PAGINA = 20;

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

function IconoCajaVacia() {
  return (
    <svg viewBox="0 0 24 24" width="32" height="32" fill="none" aria-hidden="true">
      <path
        d="M4 8.2 12 4l8 4.2v7.6L12 20l-8-4.2V8.2Zm0 0 8 4.1 8-4.1M12 12.3V20"
        stroke="currentColor"
        strokeWidth="1.6"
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

  const desde = (pedidos.numero - 1) * POR_PAGINA + 1;
  const hasta = desde + pedidos.elementos.length - 1;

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
              <span className={estilos.iconoVacio} aria-hidden="true">
                <IconoCajaVacia />
              </span>
              <p>{estado ? "No hay pedidos en este estado." : "Todavía no hay pedidos."}</p>
              {estado && (
                <Link href="/panel/pedidos" className={comunes.enlaceReiniciar}>
                  Ver todos los pedidos
                </Link>
              )}
            </div>
          ) : (
            <div className={estilos.marcoLista}>
              <table className={estilos.tabla}>
                <thead>
                  <tr>
                    <th scope="col">Pedido</th>
                    <th scope="col">Fecha</th>
                    <th scope="col">Recibe</th>
                    <th scope="col">Entrega</th>
                    <th scope="col" className={estilos.colDerecha}>
                      Total
                    </th>
                    <th scope="col">Estado</th>
                    <th scope="col" className={estilos.colDerecha}>
                      Acción
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {pedidos.elementos.map((pedido) => (
                    <tr key={pedido.id}>
                      <td className={estilos.celdaPedido}>
                        <Link
                          href={`/panel/pedidos/${pedido.id}`}
                          prefetch={false}
                          className={estilos.enlacePedido}
                        >
                          Pedido {pedido.numero}
                        </Link>
                      </td>
                      <td data-titulo="Fecha" className={estilos.celdaFecha}>
                        {formatearFecha(pedido.creadoEn)}
                      </td>
                      <td data-titulo="Recibe" className={estilos.celdaRecibe}>
                        {pedido.recibe}
                      </td>
                      <td data-titulo="Entrega">
                        <span className={estilos.entrega}>
                          <span className={estilos.iconoEntrega} aria-hidden="true">
                            {pedido.tienda ? <IconoTienda /> : <IconoEnvio />}
                          </span>
                          <span>{pedido.tienda ?? "A domicilio"}</span>
                        </span>
                      </td>
                      <td data-titulo="Total" className={estilos.celdaTotal}>
                        {formatearPrecio(pedido.total)}
                      </td>
                      <td className={estilos.celdaEstado}>
                        <span className={estilos.estado} data-estado={pedido.estado}>
                          <span className={estilos.puntoEstado} aria-hidden="true" />
                          {ESTADOS[pedido.estado]}
                        </span>
                      </td>
                      <td className={estilos.celdaAccion}>
                        <Link
                          href={`/panel/pedidos/${pedido.id}`}
                          prefetch={false}
                          aria-label={`Ver detalle del Pedido ${pedido.numero}`}
                          className={estilos.verDetalle}
                        >
                          <span>Ver detalle</span>
                          <IconoFlechaDerecha />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {pedidos.total > 0 && (
            <div className={comunes.pieTabla}>
              <p className={comunes.conteoMostrado}>
                Mostrando {desde}–{hasta} de {pedidos.total}{" "}
                {pedidos.total === 1 ? "pedido" : "pedidos"}
              </p>
              {pedidos.paginas > 1 && (
                <div className={comunes.zonaPaginacion}>
                  <Paginacion numero={pedidos.numero} paginas={pedidos.paginas} consulta={filtro} />
                </div>
              )}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
