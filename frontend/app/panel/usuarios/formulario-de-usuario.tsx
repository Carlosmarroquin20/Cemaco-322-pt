"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { enviar, leerProblema, type Problema } from "../../enviar";
import estilos from "./usuarios.module.css";

export function FormularioDeUsuario() {
  const router = useRouter();
  const [problema, setProblema] = useState<Problema>();
  const [creado, setCreado] = useState<string>();
  const [enviando, setEnviando] = useState(false);

  async function crear(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const formulario = evento.currentTarget;
    const datos = new FormData(formulario);
    const correo = String(datos.get("correo")).trim();

    setEnviando(true);
    setProblema(undefined);
    setCreado(undefined);
    const respuesta = await enviar("POST", "/api/panel/usuarios", {
      correo,
      contrasena: datos.get("contrasena"),
    }).catch(() => null);
    setEnviando(false);

    if (!respuesta?.ok) {
      setProblema(await leerProblema(respuesta, "Revisa los datos e intenta de nuevo."));
      return;
    }

    formulario.reset();
    setCreado(correo);
    router.refresh();
  }

  const { correo: errorDelCorreo, contrasena: errorDeLaContrasena } = problema?.campos ?? {};

  // Con "post", la contraseña no termina en la URL si se envía antes de que cargue JavaScript.
  return (
    <form
      method="post"
      onSubmit={crear}
      noValidate
      autoComplete="off"
      className={estilos.formulario}
    >
      <div className={estilos.campo}>
        <label htmlFor="correo">Correo</label>
        <input
          id="correo"
          name="correo"
          type="email"
          maxLength={256}
          required
          placeholder="colaborador@example.com"
          aria-invalid={errorDelCorreo ? true : undefined}
          aria-describedby={errorDelCorreo && "error-correo"}
        />
        {errorDelCorreo && (
          <p id="error-correo" className={estilos.errorCampo}>
            {errorDelCorreo}
          </p>
        )}
      </div>

      <div className={estilos.campo}>
        <div className={estilos.cabeceraCampo}>
          <label htmlFor="contrasena">Contraseña inicial</label>
          <span className={estilos.etiquetaVisible} aria-hidden="true">
            Visible para entregar
          </span>
        </div>
        {/* A la vista, porque quien la escribe tiene que entregársela a otra persona. */}
        <input
          id="contrasena"
          name="contrasena"
          type="text"
          spellCheck={false}
          maxLength={128}
          required
          placeholder="Mínimo 12 caracteres"
          aria-invalid={errorDeLaContrasena ? true : undefined}
          aria-describedby={errorDeLaContrasena ? "error-contrasena" : "ayuda-contrasena"}
        />
        {errorDeLaContrasena ? (
          <p id="error-contrasena" className={estilos.errorCampo}>
            {errorDeLaContrasena}
          </p>
        ) : (
          <p id="ayuda-contrasena" className={estilos.ayuda}>
            Al menos 12 caracteres. Pídele que la cambie al entrar.
          </p>
        )}
      </div>

      <button type="submit" disabled={enviando} className={estilos.botonPrincipal}>
        {enviando ? "Creando..." : "Crear colaborador"}
      </button>
      <p role="status" className={estilos.aviso}>
        {creado && `${creado} ya puede entrar al panel.`}
      </p>
      {problema && (
        <p role="alert" className={estilos.alertaError}>
          {problema.mensaje}
        </p>
      )}
    </form>
  );
}
