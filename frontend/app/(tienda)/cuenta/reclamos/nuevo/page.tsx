import type { Metadata } from "next";
import Link from "next/link";
import { Migas } from "../../../migas";
import comunes from "../../../tienda.module.css";
import { leerPedido, leerPedidos } from "../../consultar-cuenta";
import estilos from "../reclamos.module.css";
import { FormularioDeReclamo } from "./formulario-de-reclamo";

export const metadata: Metadata = { title: "Abrir un reclamo | Cemaco 322 PT" };

const ESTA_PAGINA = "/cuenta/reclamos/nuevo";

function IconoNuevoReclamo() {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" fill="none" aria-hidden="true">
      <path
        d="M4 5.5h16v10.5h-8l-5 4v-4H4V5.5Zm8 2.8v3.8m0 2.1v.01"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default async function Page({ searchParams }: PageProps<"/cuenta/reclamos/nuevo">) {
  const { pedido } = await searchParams;
  // Desde un pedido solo se ofrece ese. Si no, los más recientes: la primera página de Mis pedidos.
  const pedidos = pedido
    ? [await leerPedido(String(pedido), ESTA_PAGINA)]
    : (await leerPedidos("1", ESTA_PAGINA)).elementos;

  return (
    <main className={`${comunes.pagina} ${estilos.paginaReclamos}`}>
      <Migas
        pasos={[
          { texto: "Inicio", destino: "/" },
          { texto: "Mi cuenta", destino: "/cuenta" },
          { texto: "Mis reclamos", destino: "/cuenta/reclamos" },
        ]}
        actual="Abrir un reclamo"
      />

      <header className={estilos.cabeceraLista}>
        <div className={estilos.identidadLista}>
          <span className={estilos.iconoCabecera} aria-hidden="true">
            <IconoNuevoReclamo />
          </span>
          <div className={estilos.textosCabecera}>
            <h1 className={estilos.tituloPagina}>Abrir un reclamo</h1>
            <p className={estilos.subtitulo}>
              Cuéntanos qué pasó y te responderemos en Mis reclamos.
              {!pedido && " Si tu compra es más antigua, ábrelo desde ese pedido en Mis pedidos."}
            </p>
          </div>
        </div>
        <Link href="/cuenta/reclamos" className={estilos.botonVolver}>
          Volver a mis reclamos
        </Link>
      </header>

      {pedidos.length === 0 ? (
        <section className={estilos.vacio} aria-label="Sin pedidos disponibles">
          <span className={estilos.iconoVacio} aria-hidden="true">
            <IconoNuevoReclamo />
          </span>
          <p className={estilos.mensajeVacio}>
            Para abrir un reclamo necesitas un pedido, y todavía no has comprado.
          </p>
          <p className={estilos.submensajeVacio}>
            Cuando realices una compra, podrás reportar cualquier inconveniente desde aquí o desde
            el detalle de tu pedido.
          </p>
          <Link href="/productos" className={estilos.botonPrincipal}>
            Ver productos
          </Link>
        </section>
      ) : (
        <div className={estilos.disenoNuevo}>
          <section className={estilos.tarjeta} aria-label="Formulario de reclamo">
            <FormularioDeReclamo
              pedidos={pedidos.map(({ id, numero, creadoEn }) => ({ id, numero, creadoEn }))}
            />
          </section>

          <aside className={estilos.columnaLateral} aria-label="Cómo atendemos tu reclamo">
            <section className={estilos.tarjetaLateral} aria-labelledby="titulo-como-funciona">
              <h2 id="titulo-como-funciona" className={estilos.tituloLateral}>
                ¿Cómo atendemos tu reclamo?
              </h2>
              <ol className={estilos.pasosGuia}>
                <li>
                  <span className={estilos.numeroPaso} aria-hidden="true">
                    1
                  </span>
                  <span>Asociamos tu mensaje al pedido seleccionado para revisar el caso.</span>
                </li>
                <li>
                  <span className={estilos.numeroPaso} aria-hidden="true">
                    2
                  </span>
                  <span>Nuestro equipo revisa los detalles y actualiza el estado del reclamo.</span>
                </li>
                <li>
                  <span className={estilos.numeroPaso} aria-hidden="true">
                    3
                  </span>
                  <span>Podrás leer la respuesta directamente en Mis reclamos.</span>
                </li>
              </ol>
            </section>

            <section className={estilos.tarjetaLateral} aria-labelledby="titulo-enlaces-utiles">
              <h2 id="titulo-enlaces-utiles" className={estilos.tituloLateral}>
                Información útil
              </h2>
              <div className={estilos.enlacesUtiles}>
                <Link href="/servicios/garantia" className={estilos.enlaceUtil}>
                  Consultar garantía
                </Link>
                <Link href="/servicios/devoluciones" className={estilos.enlaceUtil}>
                  Consultar devoluciones
                </Link>
              </div>
            </section>
          </aside>
        </div>
      )}
    </main>
  );
}
