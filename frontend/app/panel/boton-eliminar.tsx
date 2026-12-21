"use client";

import { useRouter } from "next/navigation";
import { useId, useRef, useState } from "react";
import { enviar, leerProblema } from "../enviar";
import estilos from "./boton-eliminar.module.css";

type Props = {
  ruta: string;
  nombre: string;
  consecuencia: string;
};

export function BotonEliminar({ ruta, nombre, consecuencia }: Props) {
  const id = useId();
  const router = useRouter();
  const dialogo = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState<string>();
  const [eliminando, setEliminando] = useState(false);

  async function eliminar() {
    setEliminando(true);
    setError(undefined);
    const respuesta = await enviar("DELETE", ruta).catch(() => null);

    // Un 404 significa que alguien más ya lo eliminó.
    if (respuesta?.ok || respuesta?.status === 404) {
      // Al actualizarse la lista desaparece la fila, y con ella esta ventana.
      router.refresh();
    } else {
      setError((await leerProblema(respuesta, "No se pudo eliminar. Intenta de nuevo.")).mensaje);
      setEliminando(false);
    }
  }

  function abrir() {
    setError(undefined);
    dialogo.current?.showModal();
  }

  function cerrar() {
    setError(undefined);
    dialogo.current?.close();
  }

  return (
    <>
      <button
        type="button"
        className={estilos.peligro}
        aria-label={`Eliminar ${nombre}`}
        onClick={abrir}
      >
        Eliminar
      </button>
      <dialog
        ref={dialogo}
        className={estilos.dialogo}
        aria-labelledby={id}
        onCancel={() => setError(undefined)}
      >
        <h2 id={id}>¿Eliminar {nombre}?</h2>
        <p>{consecuencia}</p>
        {error && <p role="alert">{error}</p>}
        <div className={estilos.acciones}>
          <button type="button" className={estilos.secundario} onClick={cerrar}>
            Cancelar
          </button>
          <button
            type="button"
            className={estilos.peligro}
            disabled={eliminando}
            onClick={eliminar}
          >
            {eliminando ? "Eliminando..." : "Sí, eliminar"}
          </button>
        </div>
      </dialog>
    </>
  );
}
