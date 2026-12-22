"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { enviar, leerProblema } from "../../../enviar";
import { TEXTO_MAXIMO } from "../../../reclamos";
import estilos from "../reclamos.module.css";

type Props = { id: string; abierto: boolean };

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
      <label htmlFor="respuesta">Respuesta para el cliente</label>
      <textarea
        id="respuesta"
        required
        rows={5}
        maxLength={TEXTO_MAXIMO}
        value={texto}
        onChange={(evento) => setTexto(evento.target.value)}
      />
      <p>El cliente la verá en Mis reclamos. Después ya no se puede cambiar.</p>
      <div className={estilos.acciones}>
        <button type="submit" disabled={enviando}>
          Responder y cerrar
        </button>
        {abierto && (
          <button type="button" disabled={enviando} onClick={() => atender("revision")}>
            Empezar a revisar
          </button>
        )}
      </div>
      {error && <p role="alert">{error}</p>}
    </form>
  );
}
