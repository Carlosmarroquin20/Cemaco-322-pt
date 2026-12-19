import type { Metadata } from "next";
import { Encabezado } from "./encabezado";
import estilos from "./panel.module.css";
import { exigirSesion } from "./sesion";

export const metadata: Metadata = { title: "Panel | Cemaco 322 PT" };

export default async function Page() {
  const sesion = await exigirSesion();

  return (
    <>
      <Encabezado sesion={sesion} />
      <main className={estilos.contenido}>
        <h1>Productos</h1>
      </main>
    </>
  );
}
