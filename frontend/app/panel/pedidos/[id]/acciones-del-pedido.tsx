"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { enviar, leerProblema, type Metodo } from "../../../enviar";
import { ESTADOS, type EstadoDePedido } from "../../../pedidos";
import ventana from "../../boton-eliminar.module.css";
import estilos from "../pedidos.module.css";

type Props = { id: string; siguiente: EstadoDePedido | null; puedeCancelar: boolean };

function IconoAvanzar() {
  return (
    <svg viewBox="0 0 16 16" width="15" height="15" fill="none" aria-hidden="true">
      <path
        d="M3.5 8h9m0 0L9 4.5M12.5 8 9 11.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IconoFinalizado() {
  return (
    <svg viewBox="0 0 20 20" width="18" height="18" fill="none" aria-hidden="true">
      <circle cx="10" cy="10" r="8" stroke="currentColor" strokeWidth="1.6" />
      <path
        d="M6.8 10.2 9 12.4l4.4-4.6"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function AccionesDelPedido({ id, siguiente, puedeCancelar }: Props) {
  const router = useRouter();
  const dialogo = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState<string>();
  const [enviando, setEnviando] = useState(false);

  async function cambiar(metodo: Metodo, accion: string, cuerpo?: unknown) {
    setEnviando(true);
    setError(undefined);
    const ruta = `/api/panel/pedidos/${id}/${accion}`;
    const respuesta = await enviar(metodo, ruta, cuerpo).catch(() => null);

    if (!respuesta?.ok)
      setError(
        (await leerProblema(respuesta, "No se pudo cambiar el pedido. Intenta de nuevo.")).mensaje,
      );
    // Con un 409, otra persona ya lo cambió: se muestra el aviso junto al estado actual.
    if (respuesta?.ok || respuesta?.status === 409) router.refresh();
    dialogo.current?.close();
    setEnviando(false);
  }

  return (
    <div className={estilos.acciones}>
      {siguiente && (
        <button
          type="button"
          className={estilos.botonAvanzar}
          disabled={enviando}
          // Se envía el estado que esta persona vio como siguiente, para no saltar un paso sin querer.
          onClick={() => cambiar("PUT", "estado", { estado: siguiente })}
        >
          <span>Pasar a «{ESTADOS[siguiente]}»</span>
          <IconoAvanzar />
        </button>
      )}
      {puedeCancelar && (
        <>
          <button
            type="button"
            className={`${ventana.peligro} ${estilos.botonCancelar}`}
            disabled={enviando}
            onClick={() => {
              setError(undefined);
              dialogo.current?.showModal();
            }}
          >
            Cancelar pedido
          </button>
          <dialog ref={dialogo} className={ventana.dialogo} aria-labelledby="titulo-cancelar">
            <h2 id="titulo-cancelar">¿Cancelar este pedido?</h2>
            <p>
              Se devolverá el dinero al cliente y los productos al inventario. No se puede deshacer.
            </p>
            <div className={ventana.acciones}>
              <button
                type="button"
                className={ventana.secundario}
                onClick={() => {
                  setError(undefined);
                  dialogo.current?.close();
                }}
              >
                No, volver
              </button>
              <button
                type="button"
                className={ventana.peligro}
                disabled={enviando}
                onClick={() => cambiar("POST", "cancelacion")}
              >
                {enviando ? "Cancelando..." : "Sí, cancelar"}
              </button>
            </div>
          </dialog>
        </>
      )}
      {!siguiente && (
        <div className={estilos.finalizado}>
          <span className={estilos.iconoFinalizado} aria-hidden="true">
            <IconoFinalizado />
          </span>
          <p>Este pedido ya terminó.</p>
        </div>
      )}
      {error && (
        <p role="alert" className={estilos.alertaError}>
          {error}
        </p>
      )}
    </div>
  );
}
