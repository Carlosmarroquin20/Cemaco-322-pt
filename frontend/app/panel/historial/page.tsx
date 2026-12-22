import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { formatearFecha } from "../../fecha";
import { type Pagina, Paginacion } from "../../paginacion";
import { consultar } from "../consultar";
import { Encabezado } from "../encabezado";
import comunes from "../panel.module.css";
import { exigirSesion } from "../sesion";
import estilos from "./historial.module.css";

export const metadata: Metadata = { title: "Historial | Cemaco 322 PT" };

const ACCIONES = { Crear: "Creó", Editar: "Editó", Eliminar: "Eliminó" };
const ELEMENTOS = { Producto: "Producto", Categoria: "Categoría" };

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

export default async function Page({ searchParams }: PageProps<"/panel/historial">) {
  const { pagina = "1", elemento = "" } = await searchParams;
  const filtro: Record<string, string> = elemento ? { elemento: String(elemento) } : {};

  const sesion = await exigirSesion();
  // La API también lo rechaza. Aquí evita mostrar un error a quien escribió la dirección.
  if (sesion.rol !== "Administrador") notFound();
  const cambios = await consultar<Pagina<Cambio>>(
    `/historial?${new URLSearchParams({ ...filtro, pagina: String(pagina) })}`,
  );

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
              Quién creó, editó o eliminó productos y categorías. Las ventas están en Pedidos.
            </p>
          </div>
          {elemento && (
            <Link href="/panel/historial" className={comunes.botonVolver}>
              Ver todos los cambios
            </Link>
          )}
        </div>

        <section className={comunes.tarjetaPrincipal} aria-label="Listado de cambios">
          {cambios.elementos.length === 0 ? (
            <div className={comunes.vacio}>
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
                    <th scope="col">Producto o categoría</th>
                    <th scope="col">Qué cambió</th>
                  </tr>
                </thead>
                <tbody>
                  {cambios.elementos.map((cambio) => (
                    <tr key={cambio.id}>
                      <td>{formatearFecha(cambio.fecha)}</td>
                      <td>{cambio.responsable}</td>
                      <td>
                        <span className={estilos.accion} data-accion={cambio.accion}>
                          {ACCIONES[cambio.accion]}
                        </span>
                      </td>
                      <td>
                        <Link
                          href={`/panel/historial?elemento=${cambio.elementoId}`}
                          prefetch={false}
                        >
                          {cambio.nombre}
                        </Link>
                        <span className={estilos.tipo}>{ELEMENTOS[cambio.elemento]}</span>
                      </td>
                      <td>
                        {cambio.detalles.length > 0 && (
                          <ul className={estilos.detalles}>
                            {cambio.detalles.map((detalle) => (
                              <li key={detalle}>{detalle}</li>
                            ))}
                          </ul>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {cambios.paginas > 1 && (
            <div className={comunes.pieTabla}>
              <Paginacion numero={cambios.numero} paginas={cambios.paginas} consulta={filtro} />
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
