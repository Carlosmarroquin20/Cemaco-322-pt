import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { formatearFecha } from "../../fecha";
import { type Pagina, Paginacion } from "../../paginacion";
import { consultar } from "../consultar";
import { Encabezado } from "../encabezado";
import { IconoFlechaIzquierda } from "../iconos-panel";
import comunes from "../panel.module.css";
import { exigirSesion } from "../sesion";
import estilos from "./historial.module.css";

export const metadata: Metadata = { title: "Historial | Cemaco 322 PT" };

const ACCIONES = {
  Crear: "Creó",
  Editar: "Editó",
  Eliminar: "Eliminó",
  Suspender: "Suspendió",
  Reactivar: "Reactivó",
};
const ELEMENTOS = { Producto: "Producto", Categoria: "Categoría", Usuario: "Usuario" };
const POR_PAGINA = 20;

type Cambio = {
  id: number;
  fecha: string;
  responsable: string;
  accion: keyof typeof ACCIONES;
  elemento: keyof typeof ELEMENTOS;
  elementoId: string;
  nombre: string;
  detalles: string[];
};

function IconoReloj() {
  return (
    <svg viewBox="0 0 24 24" width="30" height="30" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="1.6" />
      <path
        d="M12 7.5v4.8l3.2 2"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IconoPersona() {
  return (
    <svg viewBox="0 0 18 18" width="15" height="15" fill="none" aria-hidden="true">
      <circle cx="9" cy="6" r="2.8" stroke="currentColor" strokeWidth="1.4" />
      <path
        d="M3.8 14.8c.7-2.5 2.6-3.9 5.2-3.9s4.5 1.4 5.2 3.9"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default async function Page({ searchParams }: PageProps<"/panel/historial">) {
  const { pagina = "1", elemento = "" } = await searchParams;
  const filtro: Record<string, string> = elemento ? { elemento: String(elemento) } : {};

  const sesion = await exigirSesion();
  // La API también lo rechaza. Aquí evita mostrar un error a quien escribió la dirección.
  if (sesion.rol !== "Administrador") notFound();
  const cambios = await consultar<Pagina<Cambio>>(
    `/historial?${new URLSearchParams({ ...filtro, pagina: String(pagina) })}`,
  );

  const desde = (cambios.numero - 1) * POR_PAGINA + 1;
  const hasta = desde + cambios.elementos.length - 1;

  return (
    <div className={comunes.fondoPanel}>
      <Encabezado sesion={sesion} actual="historial" />
      <main className={comunes.contenido}>
        <div className={comunes.titulo}>
          <div>
            <h1 className={comunes.encabezadoPagina}>
              Historial <span className={comunes.contador}>{cambios.total}</span>
            </h1>
            <p className={comunes.subtitulo}>
              Quién cambió productos, categorías y usuarios. Las ventas están en Pedidos.
            </p>
          </div>
          {elemento && (
            <Link href="/panel/historial" className={comunes.botonVolver}>
              <IconoFlechaIzquierda />
              Ver todos los cambios
            </Link>
          )}
        </div>

        <section className={comunes.tarjetaPrincipal} aria-label="Listado de cambios">
          {elemento && (
            <div className={estilos.barraFiltro}>
              <span className={estilos.avisoFiltro}>
                Mostrando únicamente los cambios del elemento seleccionado
              </span>
            </div>
          )}

          {cambios.elementos.length === 0 ? (
            <div className={comunes.vacio}>
              <span className={estilos.iconoVacio} aria-hidden="true">
                <IconoReloj />
              </span>
              <p>No hay cambios registrados.</p>
            </div>
          ) : (
            <div className={estilos.marco}>
              <table className={estilos.tabla}>
                <thead>
                  <tr>
                    <th scope="col">Fecha</th>
                    <th scope="col">Persona</th>
                    <th scope="col">Acción</th>
                    <th scope="col">Elemento</th>
                    <th scope="col">Qué cambió</th>
                  </tr>
                </thead>
                <tbody>
                  {cambios.elementos.map((cambio) => (
                    <tr key={cambio.id}>
                      <td data-titulo="Fecha" className={estilos.celdaFecha}>
                        {formatearFecha(cambio.fecha)}
                      </td>
                      <td data-titulo="Persona" className={estilos.celdaPersona}>
                        <span className={estilos.persona}>
                          <span className={estilos.iconoPersona} aria-hidden="true">
                            <IconoPersona />
                          </span>
                          <span>{cambio.responsable}</span>
                        </span>
                      </td>
                      <td className={estilos.celdaAccion}>
                        <span className={estilos.accion} data-accion={cambio.accion}>
                          <span className={estilos.puntoAccion} aria-hidden="true" />
                          {ACCIONES[cambio.accion]}
                        </span>
                      </td>
                      <td className={estilos.celdaElemento}>
                        <Link
                          href={`/panel/historial?elemento=${cambio.elementoId}`}
                          prefetch={false}
                          className={estilos.enlaceElemento}
                        >
                          {cambio.nombre}
                        </Link>
                        <span className={estilos.tipo} data-tipo={cambio.elemento}>
                          {ELEMENTOS[cambio.elemento]}
                        </span>
                      </td>
                      <td data-titulo="Qué cambió" className={estilos.celdaDetalles}>
                        {cambio.detalles.length > 0 ? (
                          <ul className={estilos.detalles}>
                            {cambio.detalles.map((detalle) => (
                              <li key={detalle} className={estilos.itemDetalle}>
                                {detalle}
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <span className={estilos.sinDetalles} aria-hidden="true">
                            —
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {cambios.elementos.length > 0 && (
            <div className={comunes.pieTabla}>
              <p className={comunes.conteoMostrado}>
                Mostrando {desde}–{hasta} de {cambios.total}{" "}
                {cambios.total === 1 ? "cambio" : "cambios"}
              </p>
              {cambios.paginas > 1 && (
                <div className={comunes.zonaPaginacion}>
                  <Paginacion numero={cambios.numero} paginas={cambios.paginas} consulta={filtro} />
                </div>
              )}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
