import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { type Pagina, Paginacion } from "../paginacion";
import { Buscador } from "./buscador";
import { consultar } from "./consultar";
import { Encabezado } from "./encabezado";
import estilos from "./panel.module.css";
import type { Producto } from "./producto";
import { exigirSesion } from "./sesion";
import { TablaDeProductos } from "./tabla-de-productos";

export const metadata: Metadata = { title: "Productos | Cemaco 322 PT" };

export default async function Page({ searchParams }: PageProps<"/panel">) {
  const { pagina = "1", buscar = "" } = await searchParams;
  const texto = String(buscar).trim();
  const filtro: Record<string, string> = texto ? { buscar: texto } : {};
  const armarConsulta = (numero: string) => new URLSearchParams({ ...filtro, pagina: numero });

  const [sesion, productos] = await Promise.all([
    exigirSesion(),
    consultar<Pagina<Producto>>(`/productos?${armarConsulta(String(pagina))}`),
  ]);

  // Pasa al eliminar el único producto de la última página.
  if (productos.numero > 1 && productos.numero > productos.paginas)
    redirect(`/panel?${armarConsulta(String(Math.max(1, productos.paginas)))}`);

  return (
    <>
      <Encabezado sesion={sesion} />
      <main className={estilos.contenido}>
        <div className={estilos.titulo}>
          <h1>Productos ({productos.total})</h1>
          <Link href="/panel/productos/nuevo" className="boton">
            Nuevo producto
          </Link>
        </div>
        {/* Con key, el campo se vacía al volver a ver todos. */}
        <Buscador key={texto} texto={texto} />
        {productos.total === 0 ? (
          <p>{texto ? `Ningún producto coincide con «${texto}».` : "Todavía no hay productos."}</p>
        ) : (
          <TablaDeProductos
            productos={productos.elementos}
            puedeEliminar={sesion.rol === "Administrador"}
          />
        )}
        <Paginacion numero={productos.numero} paginas={productos.paginas} consulta={filtro} />
      </main>
    </>
  );
}
