"use client";

import { type FormEvent, useState } from "react";
import { enviar, leerProblema, type Problema } from "../../enviar";
import type { Destino } from "./consultar-cuenta";
import estilos from "./cuenta.module.css";

const MODOS = {
  entrar: { ruta: "/api/cuenta/sesion", boton: "Entrar", ocupado: "Entrando..." },
  crear: { ruta: "/api/cuenta", boton: "Crear cuenta", ocupado: "Creando..." },
};

function IconoOjo({ visible }: { visible: boolean }) {
  return visible ? (
    <svg viewBox="0 0 20 20" width="18" height="18" fill="none" aria-hidden="true">
      <path
        d="M3 3l14 14M8.5 8.6a2.2 2.2 0 0 0 2.9 2.9M6.2 6.3C4.4 7.3 3.1 8.8 2.5 10c1.4 2.8 4.2 4.8 7.5 4.8 1.4 0 2.7-.3 3.8-.9M10 5.2c3.3 0 6.1 2 7.5 4.8-.5 1-1.2 1.9-2 2.6"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ) : (
    <svg viewBox="0 0 20 20" width="18" height="18" fill="none" aria-hidden="true">
      <path
        d="M2.5 10c1.4-2.8 4.2-4.8 7.5-4.8s6.1 2 7.5 4.8c-1.4 2.8-4.2 4.8-7.5 4.8S3.9 12.8 2.5 10Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <circle cx="10" cy="10" r="2.3" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

type Props = { modo: keyof typeof MODOS; destino: Destino };

export function FormularioDeCuenta({ modo, destino }: Props) {
  const { ruta, boton, ocupado } = MODOS[modo];
  const [problema, setProblema] = useState<Problema>();
  const [enviando, setEnviando] = useState(false);
  const [mostrarContrasena, setMostrarContrasena] = useState(false);

  async function alEnviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const datos = new FormData(evento.currentTarget);
    setProblema(undefined);
    setEnviando(true);

    const respuesta = await enviar("POST", ruta, {
      correo: String(datos.get("correo")).trim(),
      contrasena: datos.get("contrasena"),
    }).catch(() => null);

    if (respuesta?.ok) {
      // Carga completa, para que el header muestre la sesión nueva.
      location.replace(destino);
      return;
    }
    setProblema(await leerProblema(respuesta, "Revisa los datos e intenta de nuevo."));
    setEnviando(false);
  }

  const { correo: errorDelCorreo, contrasena: errorDeLaContrasena } = problema?.campos ?? {};

  // Con "post", la contraseña no termina en la URL si se envía antes de que cargue JavaScript.
  return (
    <form method="post" onSubmit={alEnviar} noValidate className={estilos.formulario}>
      <div className={estilos.campo}>
        <label htmlFor="correo" className={estilos.etiqueta}>
          Correo
        </label>
        <input
          id="correo"
          name="correo"
          type="email"
          autoComplete="username"
          placeholder="tu.correo@ejemplo.com"
          maxLength={256}
          required
          className={estilos.entrada}
          aria-invalid={errorDelCorreo ? true : undefined}
          aria-describedby={errorDelCorreo ? "error-correo" : undefined}
        />
        {errorDelCorreo && (
          <p id="error-correo" className={estilos.error}>
            {errorDelCorreo}
          </p>
        )}
      </div>

      <div className={estilos.campo}>
        <label htmlFor="contrasena" className={estilos.etiqueta}>
          Contraseña
        </label>
        <div className={estilos.campoContrasena}>
          <input
            id="contrasena"
            name="contrasena"
            type={mostrarContrasena ? "text" : "password"}
            autoComplete={modo === "crear" ? "new-password" : "current-password"}
            placeholder={modo === "crear" ? "Mínimo 12 caracteres" : "Ingresa tu contraseña"}
            maxLength={128}
            required
            className={estilos.entradaContrasena}
            aria-invalid={errorDeLaContrasena ? true : undefined}
            aria-describedby={
              errorDeLaContrasena
                ? "error-contrasena"
                : modo === "crear"
                  ? "ayuda-contrasena"
                  : undefined
            }
          />
          <button
            type="button"
            aria-label={mostrarContrasena ? "Ocultar contraseña" : "Mostrar contraseña"}
            className={estilos.botonOjo}
            onClick={() => setMostrarContrasena((actual) => !actual)}
          >
            <IconoOjo visible={mostrarContrasena} />
          </button>
        </div>
        {modo === "crear" && !errorDeLaContrasena && (
          <p id="ayuda-contrasena" className={estilos.ayudaCampo}>
            Al menos 12 caracteres. No uses la de otro sitio.
          </p>
        )}
        {errorDeLaContrasena && (
          <p id="error-contrasena" className={estilos.error}>
            {errorDeLaContrasena}
          </p>
        )}
      </div>

      {problema && (
        <p role="alert" className={estilos.alerta}>
          {problema.mensaje}
        </p>
      )}

      <button type="submit" disabled={enviando} className={estilos.botonPrincipal}>
        {enviando ? ocupado : boton}
      </button>
    </form>
  );
}
