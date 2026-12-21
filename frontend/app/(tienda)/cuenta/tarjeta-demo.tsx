"use client";

import { type FormEvent, useEffect, useState } from "react";
import { enviar, leerProblema } from "../../enviar";
import { formatearPrecio } from "../../precio";
import type { TarjetaDelCliente } from "./consultar-cuenta";
import estilos from "./cuenta.module.css";

const SEGUNDOS_VISIBLES = 30;

type Datos = { numero: string; vence: string; cvv: string };

/** En grupos de cuatro, como en una tarjeta. */
const agrupar = (numero: string) => numero.replace(/.{4}(?=.)/g, "$& ");

function IconoCandado() {
  return (
    <svg viewBox="0 0 20 20" width="16" height="16" fill="none" aria-hidden="true">
      <rect x="4" y="9" width="12" height="8" rx="2" stroke="currentColor" strokeWidth="1.6" />
      <path
        d="M6.8 9V6.8a3.2 3.2 0 1 1 6.4 0V9"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function TarjetaDemo({ tarjeta }: { tarjeta: TarjetaDelCliente }) {
  const [pidiendo, setPidiendo] = useState(false);
  const [datos, setDatos] = useState<Datos>();
  const [restantes, setRestantes] = useState(0);
  const [error, setError] = useState<string>();
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    if (!datos) return;
    // Con la hora y no contando avisos: el navegador los retrasa si la pestaña no está a la vista.
    const fin = Date.now() + SEGUNDOS_VISIBLES * 1000;
    const reloj = setInterval(() => {
      const faltan = Math.ceil((fin - Date.now()) / 1000);
      if (faltan > 0) setRestantes(faltan);
      else setDatos(undefined);
    }, 1000);
    return () => clearInterval(reloj);
  }, [datos]);

  async function confirmar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const contrasena = new FormData(evento.currentTarget).get("contrasena");
    setError(undefined);
    setEnviando(true);

    const respuesta = await enviar("POST", "/api/cuenta/tarjeta/datos", { contrasena }).catch(
      () => null,
    );
    if (respuesta?.ok) {
      setDatos(await respuesta.json());
      setRestantes(SEGUNDOS_VISIBLES);
      setPidiendo(false);
    } else {
      const { mensaje, campos } = await leerProblema(respuesta, "No se pudo. Intenta de nuevo.");
      setError(campos.contrasena ?? mensaje);
    }
    setEnviando(false);
  }

  return (
    <section aria-labelledby="titulo-tarjeta" className={estilos.seccionTarjeta}>
      <div className={estilos.cabeceraTarjeta}>
        <h2 id="titulo-tarjeta" className={estilos.tituloSeccion}>
          Tarjeta Cemaco Demo
        </h2>
        <span className={estilos.etiquetaDemo}>Solo de prueba</span>
      </div>

      {/* Estética propia de la tienda de prueba: sin rasgos de banco ni marcas de tarjetas reales. */}
      <div className={estilos.tarjetaVisual}>
        <div className={estilos.cabeceraVisual} aria-hidden="true">
          <span className={estilos.marcaTarjeta}>CEMACO 322 · DEMO</span>
          <span className={estilos.insigniaNoReal}>Sin valor monetario</span>
        </div>

        <dl className={estilos.tarjeta}>
          <div className={estilos.numero}>
            <dt>Número</dt>
            <dd>{datos ? agrupar(datos.numero) : `•••• •••• •••• ${tarjeta.ultimosCuatro}`}</dd>
          </div>
          <div>
            <dt>Vence</dt>
            <dd>{tarjeta.vence}</dd>
          </div>
          <div>
            <dt>CVV</dt>
            <dd>{datos?.cvv ?? "•••"}</dd>
          </div>
          <div className={estilos.saldo}>
            <dt>Saldo de prueba</dt>
            <dd>{formatearPrecio(tarjeta.saldo)}</dd>
          </div>
        </dl>
      </div>

      <p className={estilos.notaTarjeta}>
        No es dinero real: solo sirve para comprar en esta tienda de prueba.
      </p>

      {datos && (
        <div className={estilos.barraVisible}>
          <span className={estilos.temporizador}>
            <span className={estilos.puntoActivo} aria-hidden="true" />
            Se ocultan en {restantes} s
          </span>
          <button
            type="button"
            className={estilos.botonSecundario}
            onClick={() => setDatos(undefined)}
          >
            Ocultar ahora
          </button>
        </div>
      )}

      {!datos && !pidiendo && (
        <button type="button" className={estilos.botonVerDatos} onClick={() => setPidiendo(true)}>
          <IconoCandado />
          Ver datos completos
        </button>
      )}

      {!datos && pidiendo && (
        <form method="post" onSubmit={confirmar} noValidate className={estilos.cajaConfirmacion}>
          <div className={estilos.campo}>
            <label htmlFor="contrasena-tarjeta" className={estilos.etiqueta}>
              Confirma tu contraseña
            </label>
            <input
              id="contrasena-tarjeta"
              name="contrasena"
              type="password"
              autoComplete="current-password"
              placeholder="Escribe tu contraseña actual"
              maxLength={128}
              required
              className={estilos.entrada}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? "error-tarjeta" : undefined}
            />
          </div>
          {error && (
            <p id="error-tarjeta" role="alert" className={estilos.alerta}>
              {error}
            </p>
          )}
          <div className={estilos.acciones}>
            <button type="submit" disabled={enviando} className={estilos.botonPrincipalCompacto}>
              Ver por {SEGUNDOS_VISIBLES} segundos
            </button>
            <button
              type="button"
              className={estilos.botonSecundario}
              onClick={() => {
                setPidiendo(false);
                setError(undefined);
              }}
            >
              Cancelar
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
