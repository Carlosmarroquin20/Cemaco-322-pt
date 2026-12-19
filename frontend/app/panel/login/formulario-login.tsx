"use client";

import { type FormEvent, useState } from "react";
import { enviar } from "../enviar";

const ERROR_GENERAL = "No se pudo iniciar sesión. Intenta de nuevo.";

export function FormularioLogin() {
  const [error, setError] = useState<string>();
  const [enviando, setEnviando] = useState(false);

  async function entrar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const datos = Object.fromEntries(new FormData(evento.currentTarget));
    setEnviando(true);
    setError(undefined);

    try {
      const respuesta = await enviar("POST", "/api/panel/sesion", datos);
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
    <form method="post" onSubmit={entrar}>
      <p>
        <label htmlFor="correo">Correo</label>
        <input
          id="correo"
          name="correo"
          type="email"
          autoComplete="username"
          maxLength={256}
          required
        />
      </p>
      <p>
        <label htmlFor="contrasena">Contraseña</label>
        <input
          id="contrasena"
          name="contrasena"
          type="password"
          autoComplete="current-password"
          maxLength={128}
          required
        />
      </p>
      {error && <p role="alert">{error}</p>}
      <button type="submit" disabled={enviando}>
        {enviando ? "Entrando..." : "Entrar"}
      </button>
    </form>
  );
}
