import type { Metadata } from "next";
import { Migas } from "../migas";
import comunes from "../tienda.module.css";
import { ContenidoDelCarrito } from "./contenido-del-carrito";
import estilos from "./page.module.css";

export const metadata: Metadata = { title: "Carrito | Cemaco 322 PT" };

export default function Page() {
  return (
    <main className={comunes.pagina}>
      <Migas pasos={[{ texto: "Inicio", destino: "/" }]} actual="Mi carreta" />
      <h1 className={estilos.titulo}>Mi carreta</h1>
      <ContenidoDelCarrito />
    </main>
  );
}
