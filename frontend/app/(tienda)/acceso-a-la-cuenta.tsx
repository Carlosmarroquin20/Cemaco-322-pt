"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import estilos from "./encabezado.module.css";
import { IconoUsuario } from "./iconos";

/** Se consulta desde el navegador para que las páginas de la tienda sigan siendo iguales para todos. */
export function AccesoALaCuenta() {
  const ruta = usePathname();
  const [conSesion, setConSesion] = useState(false);

  // biome-ignore lint/correctness/useExhaustiveDependencies: ruta sincroniza el enlace si la sesión cambió entre páginas.
  useEffect(() => {
    const consultar = () => {
      fetch("/api/cuenta/sesion")
        .then((respuesta) => respuesta.json())
        .then(({ correo }) => setConSesion(Boolean(correo)))
        // Si no se pudo saber, queda "Iniciar sesión": esa página lleva a la cuenta si ya había sesión.
        .catch(() => {});
    };

    consultar();
    window.addEventListener("pageshow", consultar);
    return () => window.removeEventListener("pageshow", consultar);
  }, [ruta]);

  return (
    <Link href={conSesion ? "/cuenta" : "/cuenta/entrar"} className={estilos.accion}>
      <IconoUsuario className={estilos.iconoAccion} />
      <span>{conSesion ? "Mi cuenta" : "Iniciar sesión"}</span>
    </Link>
  );
}
