"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import estilos from "./encabezado.module.css";
import { IconoUsuario } from "./iconos";

/** Se consulta desde el navegador para que las páginas de la tienda sigan siendo iguales para todos. */
export function AccesoALaCuenta() {
  const [conSesion, setConSesion] = useState(false);

  useEffect(() => {
    fetch("/api/cuenta/sesion")
      .then((respuesta) => respuesta.json())
      .then(({ correo }) => setConSesion(Boolean(correo)))
      // Si no se pudo saber, queda "Iniciar sesión": esa página lleva a la cuenta si ya había sesión.
      .catch(() => {});
  }, []);

  return (
    <Link href={conSesion ? "/cuenta" : "/cuenta/entrar"} className={estilos.accion}>
      <IconoUsuario className={estilos.iconoAccion} />
      <span>{conSesion ? "Mi cuenta" : "Iniciar sesión"}</span>
    </Link>
  );
}
