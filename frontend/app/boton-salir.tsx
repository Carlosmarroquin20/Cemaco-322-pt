"use client";

import { useState } from "react";
import { enviar } from "./enviar";

type Props = { sesion: "/api/panel/sesion" | "/api/cuenta/sesion"; destino: string };

export function BotonSalir({ sesion, destino }: Props) {
  const [fallo, setFallo] = useState(false);

  async function salir() {
    setFallo(false);
    const respuesta = await enviar("DELETE", sesion).catch(() => null);

    // Un 401 significa que la sesión ya había terminado.
    if (respuesta?.ok || respuesta?.status === 401) {
      // Carga completa: así el botón Atrás no muestra páginas privadas guardadas en memoria.
      location.replace(destino);
    } else {
      setFallo(true);
    }
  }

  return (
    <>
      <button type="button" onClick={salir}>
        Salir
      </button>
      {fallo && <p role="alert">No se pudo cerrar la sesión. Intenta de nuevo.</p>}
    </>
  );
}
