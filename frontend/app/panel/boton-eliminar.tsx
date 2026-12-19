"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import estilos from "./boton-eliminar.module.css";
import { enviar, leerProblema } from "./enviar";

export function BotonEliminar({ id, nombre }: { id: string; nombre: string }) {
  const router = useRouter();
  const dialogo = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState<string>();
  const [eliminando, setEliminando] = useState(false);

  async function eliminar() {
    setEliminando(true);
    setError(undefined);
    const respuesta = await enviar("DELETE", `/api/panel/productos/${id}`).catch(() => null);

    // Un 404 significa que alguien más ya lo eliminó.
    if (respuesta?.ok || respuesta?.status === 404) {
      // Al actualizarse la lista desaparece la fila, y con ella esta ventana.
      router.refresh();
    } else {
      setError((await leerProblema(respuesta, "No se pudo eliminar. Intenta de nuevo.")).mensaje);
      setEliminando(false);
    }
  }

  return (
    <>
      <button
        type="button"
        className={estilos.peligro}
        aria-label={`Eliminar ${nombre}`}
        onClick={() => dialogo.current?.showModal()}
      >
        Eliminar
      </button>
      <dialog ref={dialogo} className={estilos.dialogo} aria-labelledby={`eliminar-${id}`}>
        <h2 id={`eliminar-${id}`}>¿Eliminar {nombre}?</h2>
        <p>Dejará de aparecer en la tienda y en el panel.</p>
        {error && <p role="alert">{error}</p>}
        <div className={estilos.acciones}>
          <button
            type="button"
            className={estilos.secundario}
            onClick={() => dialogo.current?.close()}
          >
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
