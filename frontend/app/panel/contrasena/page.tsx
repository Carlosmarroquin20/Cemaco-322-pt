import type { Metadata } from "next";
import { Encabezado } from "../encabezado";
import comunes from "../panel.module.css";
import { exigirSesion } from "../sesion";
import estilos from "../usuarios/usuarios.module.css";
import { FormularioDeContrasena } from "./formulario-de-contrasena";

export const metadata: Metadata = { title: "Cambiar contraseña | Cemaco 322 PT" };

function IconoCandado() {
  return (
    <svg viewBox="0 0 22 22" width="20" height="20" fill="none" aria-hidden="true">
      <rect
        x="4.5"
        y="9.5"
        width="13"
        height="9"
        rx="2.2"
        stroke="currentColor"
        strokeWidth="1.6"
      />
      <path
        d="M7.5 9.5V7a3.5 3.5 0 0 1 7 0v2.5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <circle cx="11" cy="14" r="1.2" fill="currentColor" />
    </svg>
  );
}

function IconoEscudo() {
  return (
    <svg viewBox="0 0 22 22" width="20" height="20" fill="none" aria-hidden="true">
      <path
        d="M11 2.8 4.2 5.4v5.3c0 4.4 2.9 7.6 6.8 8.7 3.9-1.1 6.8-4.3 6.8-8.7V5.4L11 2.8Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M8 11.2 10.1 13.3 14.3 8.8"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default async function Page() {
  const sesion = await exigirSesion();

  return (
    <div className={comunes.fondoPanel}>
      <Encabezado sesion={sesion} actual="contrasena" />
      <main className={comunes.contenido}>
        <div className={comunes.titulo}>
          <div>
            <h1 className={comunes.encabezadoPagina}>Cambiar contraseña</h1>
            <p className={comunes.subtitulo}>
              Al menos 12 caracteres. Si la olvidas, nadie puede recuperarla.
            </p>
          </div>
        </div>

        <div className={estilos.disenoContrasena}>
          <section
            className={`${estilos.tarjeta} ${estilos.tarjetaDestacada}`}
            aria-label="Tu contraseña"
          >
            <div className={estilos.cabeceraTarjeta}>
              <div className={estilos.tituloConIcono}>
                <span className={estilos.iconoTarjeta} aria-hidden="true">
                  <IconoCandado />
                </span>
                <div>
                  <h2>Actualiza tu clave</h2>
                  <p className={estilos.subtituloTarjeta}>{sesion.correo}</p>
                </div>
              </div>
            </div>
            <FormularioDeContrasena />
          </section>

          <aside className={estilos.tarjeta} aria-labelledby="titulo-recomendaciones-clave">
            <div className={estilos.cabeceraTarjeta}>
              <div className={estilos.tituloConIcono}>
                <span className={estilos.iconoTarjetaVerde} aria-hidden="true">
                  <IconoEscudo />
                </span>
                <h2 id="titulo-recomendaciones-clave">Seguridad de tu cuenta</h2>
              </div>
            </div>
            <ul className={estilos.listaConsejos}>
              <li>
                <span className={estilos.puntoConsejo} aria-hidden="true" />
                <span>
                  Usa una contraseña de al menos 12 caracteres, distinta a la de otros servicios.
                </span>
              </li>
              <li>
                <span className={estilos.puntoConsejo} aria-hidden="true" />
                <span>
                  Al guardarla se cerrarán automáticamente tus sesiones activas en otros equipos.
                </span>
              </li>
              <li>
                <span className={estilos.puntoConsejo} aria-hidden="true" />
                <span>
                  Guárdala en un lugar seguro: nadie en el panel puede verla ni recuperarla por ti.
                </span>
              </li>
            </ul>
          </aside>
        </div>
      </main>
    </div>
  );
}
