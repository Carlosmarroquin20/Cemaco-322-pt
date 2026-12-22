import type { Metadata } from "next";
import Link from "next/link";
import { leerServicio } from "../../consultar-servicio";
import { Migas } from "../../migas";
import { SERVICIOS } from "../../servicios";
import comunes from "../../tienda.module.css";
import estilos from "./page.module.css";

type Props = PageProps<"/servicios/[servicio]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { titulo } = await leerServicio((await params).servicio);
  return { title: `${titulo} | Cemaco 322 PT` };
}

export default async function Page({ params }: Props) {
  const servicio = await leerServicio((await params).servicio);

  return (
    <main className={comunes.pagina}>
      <Migas pasos={[{ texto: "Inicio", destino: "/" }]} actual={servicio.titulo} />
      <h1>{servicio.titulo}</h1>
      <p>{servicio.resumen}</p>

      <nav aria-label="Páginas de servicio" className={estilos.servicios}>
        {SERVICIOS.map(({ titulo, destino }) => (
          <Link
            key={destino}
            href={destino}
            aria-current={destino === `/servicios/${servicio.id}` ? "page" : undefined}
          >
            {titulo}
          </Link>
        ))}
      </nav>

      <div className={estilos.secciones}>
        {servicio.secciones.map(({ titulo, texto }) => (
          <section key={titulo} className={estilos.seccion}>
            <h2>{titulo}</h2>
            <p>{texto}</p>
          </section>
        ))}
      </div>

      <p className={estilos.nota}>
        Información de demostración de esta tienda de prueba. No son las condiciones oficiales de
        Cemaco.
      </p>
    </main>
  );
}
