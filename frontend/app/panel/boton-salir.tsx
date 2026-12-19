"use client";

import { useState } from "react";
import { enviar } from "./enviar";

export function BotonSalir() {
  const [fallo, setFallo] = useState(false);

  async function salir() {
    setFallo(false);
    const respuesta = await enviar("DELETE", "/api/panel/sesion").catch(() => null);

    // Un 401 significa que la sesión ya había terminado.
    if (respuesta?.ok || respuesta?.status === 401) {
      // Carga completa: así el botón Atrás no muestra páginas del panel guardadas en memoria.
      location.replace("/panel/login");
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
