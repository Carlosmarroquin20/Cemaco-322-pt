import type { Metadata } from "next";
import Link from "next/link";
import { Encabezado } from "../../encabezado";
import estilos from "../../panel.module.css";
import { exigirSesion } from "../../sesion";
import { FormularioProducto } from "../formulario-producto";

export const metadata: Metadata = { title: "Nuevo producto | Cemaco 322 PT" };

export default async function Page() {
  const sesion = await exigirSesion();

  return (
    <>
      <Encabezado sesion={sesion} />
      <main className={estilos.contenido}>
        <div className={estilos.titulo}>
          <h1>Nuevo producto</h1>
          <Link href="/panel">Volver a productos</Link>
        </div>
        <FormularioProducto />
      </main>
    </>
  );
}
