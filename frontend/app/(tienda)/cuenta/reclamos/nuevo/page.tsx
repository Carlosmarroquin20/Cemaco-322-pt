import type { Metadata } from "next";
import Link from "next/link";
import { Migas } from "../../../migas";
import comunes from "../../../tienda.module.css";
import { leerPedido, leerPedidos } from "../../consultar-cuenta";
import estilos from "../reclamos.module.css";
import { FormularioDeReclamo } from "./formulario-de-reclamo";

export const metadata: Metadata = { title: "Abrir un reclamo | Cemaco 322 PT" };

const ESTA_PAGINA = "/cuenta/reclamos/nuevo";

export default async function Page({ searchParams }: PageProps<"/cuenta/reclamos/nuevo">) {
  const { pedido } = await searchParams;
  // Desde un pedido solo se ofrece ese. Si no, los más recientes: la primera página de Mis pedidos.
  const pedidos = pedido
    ? [await leerPedido(String(pedido), ESTA_PAGINA)]
    : (await leerPedidos("1", ESTA_PAGINA)).elementos;

  return (
    <main className={comunes.pagina}>
      <Migas
        pasos={[
          { texto: "Inicio", destino: "/" },
          { texto: "Mi cuenta", destino: "/cuenta" },
          { texto: "Mis reclamos", destino: "/cuenta/reclamos" },
        ]}
        actual="Abrir un reclamo"
      />
      <h1>Abrir un reclamo</h1>
      {pedidos.length === 0 ? (
        <>
          <p>Para abrir un reclamo necesitas un pedido, y todavía no has comprado.</p>
          <Link href="/productos">Ver productos</Link>
        </>
      ) : (
        <>
          <p>
            Cuéntanos qué pasó y te responderemos en Mis reclamos.
            {!pedido && " Si tu compra es más antigua, ábrelo desde ese pedido en Mis pedidos."}
          </p>
          <div className={estilos.tarjeta}>
            <FormularioDeReclamo
              pedidos={pedidos.map(({ id, numero, creadoEn }) => ({ id, numero, creadoEn }))}
            />
          </div>
        </>
      )}
    </main>
  );
}
