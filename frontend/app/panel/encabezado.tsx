import Link from "next/link";
import { BotonSalir } from "../boton-salir";
import estilos from "./encabezado.module.css";
import { IconoUsuarioPanel } from "./iconos-panel";
import type { Sesion } from "./sesion";

export function Encabezado({
  sesion,
  actual = "productos",
}: {
  sesion: Sesion;
  actual?: "productos" | "categorias";
}) {
  return (
    <header className={estilos.encabezado}>
      <div className={estilos.interior}>
        <div className={estilos.marca}>
          <Link href="/panel" className={estilos.logo}>
            CEMACO
          </Link>
          <span className={estilos.insignia}>Panel 322</span>
        </div>

        <nav aria-label="Secciones del panel" className={estilos.secciones}>
          <Link href="/panel" aria-current={actual === "productos" ? "page" : undefined}>
            Productos
          </Link>
          <Link
            href="/panel/categorias"
            aria-current={actual === "categorias" ? "page" : undefined}
          >
            Categorías
          </Link>
        </nav>

        <div className={estilos.cuenta}>
          <p className={estilos.usuario}>
            <IconoUsuarioPanel className={estilos.iconoUsuario} />
            <span>
              {sesion.correo} ({sesion.rol})
            </span>
          </p>
          <BotonSalir sesion="/api/panel/sesion" destino="/panel/login" />
        </div>
      </div>
    </header>
  );
}
