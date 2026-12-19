import Link from "next/link";
import { BotonSalir } from "./boton-salir";
import estilos from "./encabezado.module.css";
import type { Sesion } from "./sesion";

export function Encabezado({ sesion }: { sesion: Sesion }) {
  return (
    <header className={estilos.encabezado}>
      <Link href="/panel" className={estilos.titulo}>
        Cemaco 322 <span>Panel</span>
      </Link>
      <p>
        {sesion.correo} ({sesion.rol})
      </p>
      <BotonSalir />
    </header>
  );
}
