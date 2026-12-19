import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { type Pagina, Paginacion } from "../paginacion";
import { consultar } from "./consultar";
import { Encabezado } from "./encabezado";
import estilos from "./panel.module.css";
import type { Producto } from "./producto";
import { exigirSesion } from "./sesion";
import { TablaDeProductos } from "./tabla-de-productos";

export const metadata: Metadata = { title: "Productos | Cemaco 322 PT" };

export default async function Page({ searchParams }: PageProps<"/panel">) {
  const { pagina = "1" } = await searchParams;
  const [sesion, productos] = await Promise.all([
    exigirSesion(),
    consultar<Pagina<Producto>>(`/productos?pagina=${encodeURIComponent(String(pagina))}`),
  ]);

  // Pasa al eliminar el único producto de la última página.
  if (productos.numero > 1 && productos.numero > productos.paginas)
    redirect(`/panel?pagina=${Math.max(1, productos.paginas)}`);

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
        {productos.total === 0 ? (
          <p>Todavía no hay productos.</p>
        ) : (
          <TablaDeProductos
            productos={productos.elementos}
            puedeEliminar={sesion.rol === "Administrador"}
          />
        )}
        <Paginacion numero={productos.numero} paginas={productos.paginas} />
      </main>
    </>
  );
}
