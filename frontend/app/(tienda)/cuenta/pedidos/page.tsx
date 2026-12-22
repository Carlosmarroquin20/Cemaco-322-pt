import type { Metadata } from "next";
import Link from "next/link";
import { formatearFecha } from "../../../fecha";
import { Paginacion } from "../../../paginacion";
import { ESTADOS } from "../../../pedidos";
import { formatearPrecio } from "../../../precio";
import { Migas } from "../../migas";
import comunes from "../../tienda.module.css";
import { leerPedidos } from "../consultar-cuenta";
import estilos from "./pedidos.module.css";

export const metadata: Metadata = { title: "Mis pedidos | Cemaco 322 PT" };

export default async function Page({ searchParams }: PageProps<"/cuenta/pedidos">) {
  const { pagina = "1" } = await searchParams;
  const pedidos = await leerPedidos(String(pagina));

  return (
    <main className={comunes.pagina}>
      <Migas
        pasos={[
          { texto: "Inicio", destino: "/" },
          { texto: "Mi cuenta", destino: "/cuenta" },
        ]}
        actual="Mis pedidos"
      />
      <h1>Mis pedidos</h1>

      {pedidos.elementos.length === 0 ? (
        <>
          <p>
            {pedidos.total === 0 ? "Todavía no has comprado." : "No hay pedidos en esta página."}
          </p>
          <Link href="/productos">Ver productos</Link>
        </>
      ) : (
        <ul className={estilos.lista}>
          {pedidos.elementos.map((pedido) => (
            <li key={pedido.id} className={estilos.pedido}>
              <div>
                <Link href={`/cuenta/pedidos/${pedido.id}`} prefetch={false}>
                  Pedido {pedido.numero}
                </Link>
                <p className={estilos.detalle}>
                  {formatearFecha(pedido.creadoEn)} · {pedido.tienda ?? "A domicilio"}
                </p>
              </div>
              <strong>{formatearPrecio(pedido.total)}</strong>
              <span className={estilos.estado} data-estado={pedido.estado}>
                {ESTADOS[pedido.estado]}
              </span>
            </li>
          ))}
        </ul>
      )}
      <Paginacion numero={pedidos.numero} paginas={pedidos.paginas} />
    </main>
  );
}
