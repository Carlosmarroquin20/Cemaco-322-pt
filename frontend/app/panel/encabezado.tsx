import Link from "next/link";
import { BotonSalir } from "../boton-salir";
import estilos from "./encabezado.module.css";
import { IconoUsuarioPanel } from "./iconos-panel";
import type { Sesion } from "./sesion";

type SeccionPanel =
  "productos" | "categorias" | "pedidos" | "reclamos" | "historial" | "usuarios" | "contrasena";

function IconoNuevaPestana() {
  return (
    <svg
      viewBox="0 0 16 16"
      width="14"
      height="14"
      fill="none"
      aria-hidden="true"
      className={estilos.iconoExterno}
    >
      <path
        d="M9.5 2.5h4v4M13.5 2.5l-6 6M6.5 4H4a1.5 1.5 0 0 0-1.5 1.5V12A1.5 1.5 0 0 0 4 13.5h6.5A1.5 1.5 0 0 0 12 12V9.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IconoProductos() {
  return (
    <svg
      viewBox="0 0 18 18"
      width="16"
      height="16"
      fill="none"
      aria-hidden="true"
      className={estilos.iconoSeccion}
    >
      <rect
        x="2.5"
        y="2.5"
        width="5.5"
        height="5.5"
        rx="1.2"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <rect
        x="10"
        y="2.5"
        width="5.5"
        height="5.5"
        rx="1.2"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <rect
        x="2.5"
        y="10"
        width="5.5"
        height="5.5"
        rx="1.2"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <rect
        x="10"
        y="10"
        width="5.5"
        height="5.5"
        rx="1.2"
        stroke="currentColor"
        strokeWidth="1.5"
      />
    </svg>
  );
}

function IconoCategorias() {
  return (
    <svg
      viewBox="0 0 18 18"
      width="16"
      height="16"
      fill="none"
      aria-hidden="true"
      className={estilos.iconoSeccion}
    >
      <path
        d="M3 9.2V4a1 1 0 0 1 1-1h5.2l5.8 5.8a1.3 1.3 0 0 1 0 1.8l-4.4 4.4a1.3 1.3 0 0 1-1.8 0L3 9.2Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <circle cx="6.6" cy="6.6" r="1" fill="currentColor" />
    </svg>
  );
}

function IconoPedidos() {
  return (
    <svg
      viewBox="0 0 18 18"
      width="16"
      height="16"
      fill="none"
      aria-hidden="true"
      className={estilos.iconoSeccion}
    >
      <path
        d="M3 6.2 9 3l6 3.2v5.6L9 15l-6-3.2V6.2Zm0 0 6 3.1 6-3.1M9 9.3V15"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IconoReclamos() {
  return (
    <svg
      viewBox="0 0 18 18"
      width="16"
      height="16"
      fill="none"
      aria-hidden="true"
      className={estilos.iconoSeccion}
    >
      <path
        d="M3 4.2h12v8.2H9l-3.6 2.8v-2.8H3V4.2Zm6 2.2v2.6m0 1.6v.01"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IconoHistorial() {
  return (
    <svg
      viewBox="0 0 18 18"
      width="16"
      height="16"
      fill="none"
      aria-hidden="true"
      className={estilos.iconoSeccion}
    >
      <circle cx="9" cy="9" r="6.5" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M9 5.6v3.6l2.4 1.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IconoLlave() {
  return (
    <svg
      viewBox="0 0 16 16"
      width="14"
      height="14"
      fill="none"
      aria-hidden="true"
      className={estilos.iconoExterno}
    >
      <circle cx="5.5" cy="8" r="2.7" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M8.2 8h5.3m-1.8 0v2.1m-2-2.1v1.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IconoUsuarios() {
  return (
    <svg
      viewBox="0 0 18 18"
      width="16"
      height="16"
      fill="none"
      aria-hidden="true"
      className={estilos.iconoSeccion}
    >
      <circle cx="9" cy="6" r="2.8" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M3.6 15c.7-2.6 2.7-4 5.4-4s4.7 1.4 5.4 4"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function Encabezado({
  sesion,
  actual = "productos",
}: {
  sesion: Sesion;
  actual?: SeccionPanel;
}) {
  return (
    <>
      <header className={estilos.franjaSuperior}>
        <div className={estilos.interiorSuperior}>
          <div className={estilos.marca}>
            <Link href="/panel" className={estilos.logo}>
              CEMACO
            </Link>
            <span className={estilos.insignia}>Panel 322</span>
          </div>

          <div className={estilos.utilidades}>
            <p className={estilos.usuario}>
              <IconoUsuarioPanel className={estilos.iconoUsuario} />
              <span className={estilos.correo}>{sesion.correo}</span>
              <span
                className={
                  sesion.rol === "Administrador" ? estilos.rolAdmin : estilos.rolColaborador
                }
              >
                {sesion.rol === "Administrador" && (
                  <span className={estilos.puntoAdmin} aria-hidden="true" />
                )}
                {sesion.rol}
              </span>
            </p>

            <span className={estilos.divisor} aria-hidden="true" />

            <div className={estilos.accionesUsuario}>
              <Link
                href="/productos"
                target="_blank"
                rel="noopener noreferrer"
                className={estilos.verTienda}
              >
                <span>Ver tienda</span>
                <IconoNuevaPestana />
              </Link>

              <Link
                href="/panel/contrasena"
                aria-current={actual === "contrasena" ? "page" : undefined}
                className={estilos.enlaceCuenta}
              >
                <IconoLlave />
                <span>Cambiar contraseña</span>
              </Link>

              <BotonSalir sesion="/api/panel/sesion" destino="/panel/login" />
            </div>
          </div>
        </div>
      </header>

      <div className={estilos.barraNavegacion}>
        <nav aria-label="Secciones del panel" className={estilos.secciones}>
          <Link href="/panel" aria-current={actual === "productos" ? "page" : undefined}>
            <IconoProductos />
            <span>Productos</span>
          </Link>
          <Link
            href="/panel/categorias"
            aria-current={actual === "categorias" ? "page" : undefined}
          >
            <IconoCategorias />
            <span>Categorías</span>
          </Link>
          <Link href="/panel/pedidos" aria-current={actual === "pedidos" ? "page" : undefined}>
            <IconoPedidos />
            <span>Pedidos</span>
          </Link>
          <Link href="/panel/reclamos" aria-current={actual === "reclamos" ? "page" : undefined}>
            <IconoReclamos />
            <span>Reclamos</span>
          </Link>
          {sesion.rol === "Administrador" && (
            <>
              <Link
                href="/panel/historial"
                aria-current={actual === "historial" ? "page" : undefined}
              >
                <IconoHistorial />
                <span>Historial</span>
              </Link>
              <Link
                href="/panel/usuarios"
                aria-current={actual === "usuarios" ? "page" : undefined}
              >
                <IconoUsuarios />
                <span>Usuarios</span>
              </Link>
            </>
          )}
        </nav>
      </div>
    </>
  );
}
