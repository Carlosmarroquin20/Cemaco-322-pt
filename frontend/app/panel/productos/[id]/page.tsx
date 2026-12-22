import type { Metadata } from "next";
import Link from "next/link";
import type { Categoria } from "../../../categorias";
import { consultar } from "../../consultar";
import { Encabezado } from "../../encabezado";
import { IconoFlechaIzquierda } from "../../iconos-panel";
import estilos from "../../panel.module.css";
import type { Producto } from "../../producto";
import { exigirSesion } from "../../sesion";
import { EditarProducto } from "../editar-producto";

export const metadata: Metadata = { title: "Editar producto | Cemaco 322 PT" };

export default async function Page({ params }: PageProps<"/panel/productos/[id]">) {
  const { id } = await params;
  const [sesion, producto, categorias] = await Promise.all([
    exigirSesion(),
    consultar<Producto>(`/productos/${encodeURIComponent(id)}`),
    consultar<Categoria[]>("/categorias"),
  ]);

  return (
    <div className={estilos.fondoPanel}>
      <Encabezado sesion={sesion} />
      <main className={estilos.contenido}>
        <nav aria-label="Ruta de navegación" className={estilos.migas}>
          <Link href="/panel">Productos</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">Editar producto</span>
        </nav>

        <div className={estilos.titulo}>
          <div>
            <h1 className={estilos.encabezadoPagina}>{producto.nombre}</h1>
            <p className={estilos.subtitulo}>SKU {producto.sku} · Edita los datos y las imágenes</p>
            {sesion.rol === "Administrador" && (
              <Link href={`/panel/historial?elemento=${producto.id}`}>Ver su historial</Link>
            )}
          </div>
          <Link href="/panel" className={estilos.botonVolver}>
            <IconoFlechaIzquierda />
            Volver a productos
          </Link>
        </div>

        <EditarProducto inicial={producto} categorias={categorias} />
      </main>
    </div>
  );
}
