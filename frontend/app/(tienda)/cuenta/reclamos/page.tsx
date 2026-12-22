import type { Metadata } from "next";
import Link from "next/link";
import { formatearFecha } from "../../../fecha";
import { Paginacion } from "../../../paginacion";
import { ESTADOS_DE_RECLAMO, MOTIVOS } from "../../../reclamos";
import { Migas } from "../../migas";
import comunes from "../../tienda.module.css";
import { leerReclamos } from "../consultar-cuenta";
import estilos from "./reclamos.module.css";

export const metadata: Metadata = { title: "Mis reclamos | Cemaco 322 PT" };

export default async function Page({ searchParams }: PageProps<"/cuenta/reclamos">) {
  const { pagina = "1" } = await searchParams;
  const reclamos = await leerReclamos(String(pagina));

  return (
    <main className={comunes.pagina}>
      <Migas
        pasos={[
          { texto: "Inicio", destino: "/" },
          { texto: "Mi cuenta", destino: "/cuenta" },
        ]}
        actual="Mis reclamos"
      />
      <div className={estilos.titulo}>
        <h1>Mis reclamos</h1>
        <Link href="/cuenta/reclamos/nuevo">Abrir un reclamo</Link>
      </div>

      {reclamos.elementos.length === 0 ? (
        <p>
          {reclamos.total === 0 ? "No has abierto reclamos." : "No hay reclamos en esta página."}
        </p>
      ) : (
        <ul className={estilos.lista}>
          {reclamos.elementos.map((reclamo) => (
            <li key={reclamo.id} className={estilos.reclamo}>
              <div className={estilos.cabecera}>
                <h2>Reclamo {reclamo.numero}</h2>
                <span className={estilos.estado} data-estado={reclamo.estado}>
                  {ESTADOS_DE_RECLAMO[reclamo.estado]}
                </span>
              </div>
              <p className={estilos.detalle}>
                <Link href={`/cuenta/pedidos/${reclamo.pedidoId}`} prefetch={false}>
                  Pedido {reclamo.numeroDePedido}
                </Link>{" "}
                · {MOTIVOS[reclamo.motivo]} · {formatearFecha(reclamo.creadoEn)}
              </p>
              <p className={estilos.texto}>{reclamo.descripcion}</p>
              {reclamo.respuesta && reclamo.atendidoEn && (
                <div className={estilos.respuesta}>
                  <h3>Respuesta de la tienda</h3>
                  <p className={estilos.texto}>{reclamo.respuesta}</p>
                  <p className={estilos.detalle}>{formatearFecha(reclamo.atendidoEn)}</p>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      <Paginacion numero={reclamos.numero} paginas={reclamos.paginas} />
    </main>
  );
}
