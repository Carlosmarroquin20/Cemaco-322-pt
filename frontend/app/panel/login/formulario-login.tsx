"use client";

import { type FormEvent, useRef, useState } from "react";
import { enviar } from "../../enviar";
import { IconoAlerta, IconoCandado, IconoCorreo, IconoOjo, IconoOjoTachado } from "./iconos-login";
import estilos from "./login.module.css";

const ERROR_GENERAL = "No se pudo iniciar sesión. Intenta de nuevo.";

// El backend acepta correos sin punto (como admin@cemaco); aquí solo comprobamos que no esté vacío.
function validarCorreo(valor: string): string | undefined {
  if (!valor.trim()) return "Escribe tu correo.";
  return undefined;
}

function validarContrasena(valor: string): string | undefined {
  if (!valor) return "Escribe tu contraseña.";
  return undefined;
}

export function FormularioLogin() {
  const [error, setError] = useState<string>();
  const [errorCorreo, setErrorCorreo] = useState<string>();
  const [errorContrasena, setErrorContrasena] = useState<string>();
  const [mostrarContrasena, setMostrarContrasena] = useState(false);
  const [enviando, setEnviando] = useState(false);

  const refCorreo = useRef<HTMLInputElement>(null);
  const refContrasena = useRef<HTMLInputElement>(null);

  async function entrar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const datosFormulario = new FormData(evento.currentTarget);
    const correo = String(datosFormulario.get("correo") ?? "");
    const contrasena = String(datosFormulario.get("contrasena") ?? "");

    const avisoCorreo = validarCorreo(correo);
    const avisoContrasena = validarContrasena(contrasena);

    if (avisoCorreo || avisoContrasena) {
      setErrorCorreo(avisoCorreo);
      setErrorContrasena(avisoContrasena);
      setError(undefined);
      if (avisoCorreo) refCorreo.current?.focus();
      else refContrasena.current?.focus();
      return;
    }

    setErrorCorreo(undefined);
    setErrorContrasena(undefined);
    setEnviando(true);
    setError(undefined);

    try {
      const respuesta = await enviar("POST", "/api/panel/sesion", { correo, contrasena });
      if (respuesta.ok) {
        location.replace("/panel");
        return;
      }
      const problema = await respuesta.json();
      setError(problema.detail ?? ERROR_GENERAL);
    } catch {
      setError(ERROR_GENERAL);
    }
    setEnviando(false);
  }

  // Con "post", la contraseña no termina en la URL si se envía antes de que cargue JavaScript.
  return (
    <form method="post" onSubmit={entrar} noValidate className={estilos.formulario}>
      <div className={estilos.campo}>
        <label htmlFor="correo" className={estilos.etiqueta}>
          Correo
        </label>
        <div className={estilos.cajaEntrada}>
          <IconoCorreo className={estilos.iconoEntrada} />
          <input
            ref={refCorreo}
            id="correo"
            name="correo"
            type="email"
            autoComplete="username"
            placeholder="colaborador@example.com"
            maxLength={256}
            required
            className={estilos.entrada}
            aria-invalid={errorCorreo ? "true" : undefined}
            aria-describedby={errorCorreo ? "error-correo" : undefined}
            onInput={(evento) => {
              if (errorCorreo) setErrorCorreo(validarCorreo(evento.currentTarget.value));
            }}
          />
        </div>
        {errorCorreo && (
          <p id="error-correo" className={estilos.errorCampo}>
            {errorCorreo}
          </p>
        )}
      </div>

      <div className={estilos.campo}>
        <label htmlFor="contrasena" className={estilos.etiqueta}>
          Contraseña
        </label>
        <div className={estilos.cajaEntrada}>
          <IconoCandado className={estilos.iconoEntrada} />
          <input
            ref={refContrasena}
            id="contrasena"
            name="contrasena"
            type={mostrarContrasena ? "text" : "password"}
            autoComplete="current-password"
            placeholder="Ingresa tu contraseña"
            maxLength={128}
            required
            className={estilos.entradaConAccion}
            aria-invalid={errorContrasena ? "true" : undefined}
            aria-describedby={errorContrasena ? "error-contrasena" : undefined}
            onInput={(evento) => {
              if (errorContrasena)
                setErrorContrasena(validarContrasena(evento.currentTarget.value));
            }}
          />
          <button
            type="button"
            className={estilos.botonOjo}
            onClick={() => setMostrarContrasena((actual) => !actual)}
            aria-label={mostrarContrasena ? "Ocultar contraseña" : "Mostrar contraseña"}
          >
            {mostrarContrasena ? <IconoOjoTachado /> : <IconoOjo />}
          </button>
        </div>
        {errorContrasena && (
          <p id="error-contrasena" className={estilos.errorCampo}>
            {errorContrasena}
          </p>
        )}
      </div>

      {error && (
        <div className={estilos.alertaError}>
          <IconoAlerta className={estilos.iconoAlerta} />
          <p role="alert" className={estilos.textoAlerta}>
            {error}
          </p>
        </div>
      )}

      <button type="submit" disabled={enviando} className={estilos.botonEntrar}>
        {enviando ? "Entrando..." : "Entrar"}
      </button>
    </form>
  );
}
