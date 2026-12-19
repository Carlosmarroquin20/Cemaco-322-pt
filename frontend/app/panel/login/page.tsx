import type { Metadata } from "next";
import Link from "next/link";
import { FormularioLogin } from "./formulario-login";
import { IconoCandado, IconoFlechaIzquierda, IconoVerificacion } from "./iconos-login";
import estilos from "./login.module.css";

export const metadata: Metadata = { title: "Iniciar sesión | Cemaco 322 PT" };

export default function Page() {
  return (
    <div className={estilos.pagina}>
      <aside className={estilos.marca} aria-label="Información del portal interno">
        <div className={estilos.interiorMarca}>
          <div className={estilos.cabeceraMarca}>
            <span className={estilos.logo}>CEMACO</span>
            <span className={estilos.insigniaPanel}>Panel 322</span>
          </div>

          <div className={estilos.contenidoMarca}>
            <p className={estilos.titularMarca}>Gestión de catálogo e inventario</p>
            <span className={estilos.lineaAcento} aria-hidden="true" />
            <p className={estilos.descripcionMarca}>
              Administra productos, precios, existencias y publicación en tienda desde un solo
              lugar.
            </p>
            <ul className={estilos.beneficios}>
              <li>
                <IconoVerificacion className={estilos.iconoCheck} />
                <span>Aviso de productos con stock bajo</span>
              </li>
              <li>
                <IconoVerificacion className={estilos.iconoCheck} />
                <span>Publicación controlada en tienda en línea</span>
              </li>
              <li>
                <IconoVerificacion className={estilos.iconoCheck} />
                <span>Acceso seguro para colaboradores</span>
              </li>
            </ul>
          </div>

          <p className={estilos.pieMarca}>Prueba técnica. Este no es el sitio oficial de Cemaco</p>
        </div>
      </aside>

      <main className={estilos.zonaFormulario}>
        <section className={estilos.tarjeta} aria-labelledby="titulo-login">
          <div className={estilos.encabezadoTarjeta}>
            <p className={estilos.etiquetaAcceso}>Acceso para colaboradores</p>
            <h1 id="titulo-login">Iniciar sesión</h1>
            <p className={estilos.subtitulo}>Ingresa tus credenciales del Panel Cemaco 322</p>
          </div>

          <FormularioLogin />

          <div className={estilos.pieTarjeta}>
            <p className={estilos.avisoSeguridad}>
              <IconoCandado className={estilos.iconoCandadoPie} />
              <span>Acceso restringido a personal autorizado</span>
            </p>
            <Link href="/" className={estilos.enlaceTienda}>
              <IconoFlechaIzquierda className={estilos.iconoFlecha} />
              <span>Ir a la tienda</span>
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
