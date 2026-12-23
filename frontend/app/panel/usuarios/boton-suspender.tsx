"use client";

import { useRouter } from "next/navigation";
import { useId, useRef, useState } from "react";
import { enviar, leerProblema } from "../../enviar";
import ventana from "../boton-eliminar.module.css";
import type { Usuario } from "./usuario";
import estilos from "./usuarios.module.css";

export function BotonSuspender({ usuario: { id, correo, suspendido } }: { usuario: Usuario }) {
  const idTitulo = useId();
  const router = useRouter();
  const dialogo = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState<string>();
  const [enviando, setEnviando] = useState(false);

  async function cambiar() {
    setEnviando(true);
    setError(undefined);
    const respuesta = await enviar(
      suspendido ? "DELETE" : "PUT",
      `/api/panel/usuarios/${id}/suspension`,
    ).catch(() => null);
    setEnviando(false);

    if (!respuesta?.ok) {
      setError((await leerProblema(respuesta, "No se pudo guardar. Intenta de nuevo.")).mensaje);
      return;
    }
    dialogo.current?.close();
    router.refresh();
  }

  const aviso = error && (
    <p role="alert" className={estilos.alertaError}>
      {error}
    </p>
  );

  // Reactivar no pide confirmación: no interrumpe el trabajo de nadie y se deshace con otro clic.
  if (suspendido)
    return (
      <>
        <button
          type="button"
          className={estilos.botonReactivar}
          aria-label={`Reactivar ${correo}`}
          disabled={enviando}
          onClick={cambiar}
        >
          {enviando ? "Reactivando..." : "Reactivar"}
        </button>
        {aviso}
      </>
    );

  return (
    <>
      <button
        type="button"
        className={`${ventana.peligro} ${estilos.botonSuspender}`}
        aria-label={`Suspender ${correo}`}
        onClick={() => {
          setError(undefined);
          dialogo.current?.showModal();
        }}
      >
        Suspender
      </button>
      <dialog ref={dialogo} className={ventana.dialogo} aria-labelledby={idTitulo}>
        <h2 id={idTitulo}>¿Suspender {correo}?</h2>
        <p>Se cerrará su sesión y no podrá entrar hasta que lo reactives.</p>
        {aviso}
        <div className={ventana.acciones}>
          <button
            type="button"
            className={ventana.secundario}
            onClick={() => {
              setError(undefined);
              dialogo.current?.close();
            }}
          >
            Cancelar
          </button>
          <button type="button" className={ventana.peligro} disabled={enviando} onClick={cambiar}>
            {enviando ? "Suspendiendo..." : "Sí, suspender"}
          </button>
        </div>
      </dialog>
    </>
  );
}
