import type { Metadata } from "next";
import Link from "next/link";
import { consultar } from "../../consultar";
import { Encabezado } from "../../encabezado";
import estilos from "../../panel.module.css";
import type { Producto } from "../../producto";
import { exigirSesion } from "../../sesion";
import { FormularioProducto } from "../formulario-producto";

export const metadata: Metadata = { title: "Editar producto | Cemaco 322 PT" };

export default async function Page({ params }: PageProps<"/panel/productos/[id]">) {
  const { id } = await params;
  const [sesion, producto] = await Promise.all([
    exigirSesion(),
    consultar<Producto>(`/productos/${encodeURIComponent(id)}`),
  ]);

  return (
    <>
      <Encabezado sesion={sesion} />
      <main className={estilos.contenido}>
        <div className={estilos.titulo}>
          <h1>Editar producto</h1>
          <Link href="/panel">Volver a productos</Link>
        </div>
        <FormularioProducto inicial={producto} />
      </main>
    </>
  );
}
