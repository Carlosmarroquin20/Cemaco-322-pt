"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useState } from "react";
import { enviar, leerProblema, type Problema } from "../../../../enviar";
import { formatearFecha } from "../../../../fecha";
import type { PedidoEnLista } from "../../../../pedidos";
import { MOTIVOS, TEXTO_MAXIMO } from "../../../../reclamos";
import { leerBorrador, olvidarBorrador } from "../../../borrador-de-reclamo";
import cuenta from "../../cuenta.module.css";
import estilos from "../reclamos.module.css";

type Props = { pedidos: Pick<PedidoEnLista, "id" | "numero" | "creadoEn">[] };

function IconoFlechaSelect() {
  return (
    <svg
      viewBox="0 0 16 16"
      width="16"
      height="16"
      fill="none"
      aria-hidden="true"
      className={estilos.flechaSelect}
    >
      <path
        d="M4.2 6.2 8 10l3.8-3.8"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function FormularioDeReclamo({ pedidos }: Props) {
  const router = useRouter();
  const [motivo, setMotivo] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [problema, setProblema] = useState<Problema>();
  const [enviando, setEnviando] = useState(false);

  // Después de cargar: el servidor no conoce lo que preparó el asistente.
  useEffect(() => {
    const borrador = leerBorrador();
    if (!borrador) return;
    setMotivo(borrador.motivo);
    setDescripcion(borrador.descripcion);
  }, []);

  async function alEnviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const pedido = new FormData(evento.currentTarget).get("pedido");
    setProblema(undefined);
    setEnviando(true);

    const respuesta = await enviar("POST", `/api/cuenta/pedidos/${pedido}/reclamos`, {
      motivo,
      descripcion,
    }).catch(() => null);

    if (respuesta?.ok) {
      olvidarBorrador();
      router.replace("/cuenta/reclamos");
      return;
    }
    setProblema(await leerProblema(respuesta, "Revisa los datos e intenta de nuevo."));
    setEnviando(false);
  }

  const errorDelTexto = problema?.campos.descripcion;

  // Con "post", el texto no termina en la dirección si se envía antes de que cargue JavaScript.
  return (
    <form method="post" onSubmit={alEnviar} className={cuenta.formulario}>
      <div className={cuenta.campo}>
        <label htmlFor="pedido" className={cuenta.etiqueta}>
          Pedido
        </label>
        <div className={estilos.envoltorioSelect}>
          <select
            id="pedido"
            name="pedido"
            required
            defaultValue={pedidos.length === 1 ? pedidos[0]?.id : ""}
            className={`${cuenta.entrada} ${estilos.select}`}
          >
            <option value="">Elige uno</option>
            {pedidos.map(({ id, numero, creadoEn }) => (
              <option key={id} value={id}>
                Pedido {numero}, {formatearFecha(creadoEn)}
              </option>
            ))}
          </select>
          <IconoFlechaSelect />
        </div>
      </div>

      <div className={cuenta.campo}>
        <label htmlFor="motivo" className={cuenta.etiqueta}>
          Motivo
        </label>
        <div className={estilos.envoltorioSelect}>
          <select
            id="motivo"
            required
            value={motivo}
            onChange={(evento) => setMotivo(evento.target.value)}
            className={`${cuenta.entrada} ${estilos.select}`}
          >
            <option value="">Elige uno</option>
            {Object.entries(MOTIVOS).map(([clave, texto]) => (
              <option key={clave} value={clave}>
                {texto}
              </option>
            ))}
          </select>
          <IconoFlechaSelect />
        </div>
      </div>

      <div className={cuenta.campo}>
        <div className={estilos.cabeceraCampo}>
          <label htmlFor="descripcion" className={cuenta.etiqueta}>
            ¿Qué pasó?
          </label>
          <span className={estilos.contadorTexto} aria-hidden="true">
            {descripcion.length} / {TEXTO_MAXIMO}
          </span>
        </div>
        <textarea
          id="descripcion"
          required
          rows={6}
          maxLength={TEXTO_MAXIMO}
          value={descripcion}
          onChange={(evento) => setDescripcion(evento.target.value)}
          placeholder="Describe el problema con tu pedido para poder ayudarte mejor..."
          className={`${cuenta.entrada} ${estilos.area}`}
          aria-invalid={errorDelTexto ? true : undefined}
          aria-describedby={errorDelTexto ? "error-descripcion" : "ayuda-descripcion"}
        />
        {errorDelTexto ? (
          <p id="error-descripcion" className={cuenta.error}>
            {errorDelTexto}
          </p>
        ) : (
          <p id="ayuda-descripcion" className={cuenta.ayudaCampo}>
            Hasta {TEXTO_MAXIMO} caracteres. No escribas contraseñas ni datos de tu tarjeta.
          </p>
        )}
      </div>

      {problema && (
        <p role="alert" className={cuenta.alerta}>
          {problema.mensaje}
        </p>
      )}

      <button type="submit" disabled={enviando} className={cuenta.botonPrincipal}>
        {enviando ? "Enviando..." : "Enviar reclamo"}
      </button>
    </form>
  );
}
