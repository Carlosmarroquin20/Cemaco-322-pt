"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { enviar, leerProblema } from "../../../enviar";
import { TEXTO_MAXIMO } from "../../../reclamos";
import estilos from "../reclamos.module.css";

type Props = { id: string; abierto: boolean };

function IconoAviso() {
  return (
    <svg viewBox="0 0 18 18" width="16" height="16" fill="none" aria-hidden="true">
      <circle cx="9" cy="9" r="7.2" stroke="currentColor" strokeWidth="1.5" />
      <path d="M9 5.5v4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="9" cy="12.2" r="0.85" fill="currentColor" />
    </svg>
  );
}

export function AtenderReclamo({ id, abierto }: Props) {
  const router = useRouter();
  const [texto, setTexto] = useState("");
  const [error, setError] = useState<string>();
  const [enviando, setEnviando] = useState(false);

  async function atender(accion: "revision" | "respuesta", cuerpo?: unknown) {
    setEnviando(true);
    setError(undefined);
    const ruta = `/api/panel/reclamos/${id}/${accion}`;
    const respuesta = await enviar("POST", ruta, cuerpo).catch(() => null);

    if (!respuesta?.ok) {
      const general = "No se pudo guardar. Intenta de nuevo.";
      const { mensaje, campos } = await leerProblema(respuesta, general);
      setError(campos.respuesta ?? mensaje);
    }
    // Con un 409, otra persona ya lo atendió: se muestra el aviso junto al estado actual.
    if (respuesta?.ok || respuesta?.status === 409) router.refresh();
    setEnviando(false);
  }

  function responder(evento: FormEvent) {
    evento.preventDefault();
    atender("respuesta", { respuesta: texto });
  }

  return (
    <form method="post" onSubmit={responder} className={estilos.formulario}>
      <div className={estilos.cabeceraCampo}>
        <label htmlFor="respuesta" className={estilos.etiquetaCampo}>
          Respuesta para el cliente
        </label>
        <span className={estilos.contadorTexto} aria-hidden="true">
          {texto.length} / {TEXTO_MAXIMO}
        </span>
      </div>
      <textarea
        id="respuesta"
        required
        rows={5}
        maxLength={TEXTO_MAXIMO}
        value={texto}
        onChange={(evento) => setTexto(evento.target.value)}
        placeholder="Escribe una respuesta clara con la solución para el cliente..."
        className={estilos.areaRespuesta}
      />
      <div className={estilos.avisoDefinitivo}>
        <span className={estilos.iconoAviso} aria-hidden="true">
          <IconoAviso />
        </span>
        <p>El cliente la verá en Mis reclamos. Después ya no se puede cambiar.</p>
      </div>
      <div className={estilos.acciones}>
        <button type="submit" disabled={enviando} className={estilos.botonResponder}>
          Responder y cerrar
        </button>
        {abierto && (
          <button
            type="button"
            disabled={enviando}
            onClick={() => atender("revision")}
            className={estilos.botonRevisar}
          >
            Empezar a revisar
          </button>
        )}
      </div>
      {error && (
        <p role="alert" className={estilos.alertaError}>
          {error}
        </p>
      )}
    </form>
  );
}
