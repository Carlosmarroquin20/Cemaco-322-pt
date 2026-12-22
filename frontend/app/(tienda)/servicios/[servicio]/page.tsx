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

function IconoAviso() {
  return (
    <svg viewBox="0 0 20 20" width="18" height="18" fill="none" aria-hidden="true">
      <circle cx="10" cy="10" r="8" stroke="currentColor" strokeWidth="1.6" />
      <path d="M10 9v4.2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="10" cy="6.4" r="0.9" fill="currentColor" />
    </svg>
  );
}

export default async function Page({ params }: Props) {
  const servicio = await leerServicio((await params).servicio);
  const actual = SERVICIOS.find(({ destino }) => destino === `/servicios/${servicio.id}`);
  const IconoActual = actual?.icono;

  return (
    <main className={`${comunes.pagina} ${estilos.paginaServicio}`}>
      <Migas pasos={[{ texto: "Inicio", destino: "/" }]} actual={servicio.titulo} />

      <header className={estilos.heroServicio}>
        {IconoActual && (
          <span className={estilos.iconoHero} aria-hidden="true">
            <IconoActual className={estilos.svgHero} />
          </span>
        )}
        <div className={estilos.textosHero}>
          <span className={estilos.etiquetaHero}>Centro de ayuda</span>
          <h1 className={estilos.tituloHero}>{servicio.titulo}</h1>
          <p className={estilos.resumenHero}>{servicio.resumen}</p>
        </div>
      </header>

      <nav aria-label="Páginas de servicio" className={estilos.servicios}>
        {SERVICIOS.map(({ titulo, destino, icono: Icono }) => (
          <Link
            key={destino}
            href={destino}
            aria-current={destino === `/servicios/${servicio.id}` ? "page" : undefined}
            className={estilos.pestana}
          >
            <Icono className={estilos.iconoPestana} />
            <span>{titulo}</span>
          </Link>
        ))}
      </nav>

      <div className={estilos.secciones}>
        {servicio.secciones.map(({ titulo, texto }, indice) => (
          <section key={titulo} className={estilos.seccion}>
            <div className={estilos.cabeceraSeccion}>
              <span className={estilos.numeroSeccion} aria-hidden="true">
                {String(indice + 1).padStart(2, "0")}
              </span>
              <h2>{titulo}</h2>
            </div>
            <p className={estilos.textoSeccion}>{texto}</p>
          </section>
        ))}
      </div>

      <section className={estilos.tarjetaAyuda} aria-labelledby="titulo-ayuda-servicio">
        <div className={estilos.cuerpoAyuda}>
          <h2 id="titulo-ayuda-servicio" className={estilos.tituloAyuda}>
            ¿Necesitas ayuda con una compra?
          </h2>
          <p className={estilos.textoAyuda}>
            Revisa el seguimiento de tus pedidos o abre un reclamo directamente desde tu cuenta.
          </p>
        </div>
        <div className={estilos.accionesAyuda}>
          <Link href="/cuenta/pedidos" className={estilos.botonPrincipal}>
            Ver mis pedidos
          </Link>
          <Link href="/cuenta/reclamos/nuevo" className={estilos.botonSecundario}>
            Abrir un reclamo
          </Link>
        </div>
      </section>

      <aside className={estilos.nota} aria-label="Aviso de demostración">
        <span className={estilos.iconoNota} aria-hidden="true">
          <IconoAviso />
        </span>
        <p>
          Información de demostración de esta tienda de prueba. No son las condiciones oficiales de
          Cemaco.
        </p>
      </aside>
    </main>
  );
}
