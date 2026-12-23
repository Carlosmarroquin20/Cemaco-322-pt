"use client";

import { type FormEvent, useState } from "react";
import { enviar, leerProblema, type Problema } from "../../enviar";
import estilos from "../usuarios/usuarios.module.css";

const CAMPOS = [
  { nombre: "actual", etiqueta: "Contraseña actual", autocompletar: "current-password" },
  { nombre: "nueva", etiqueta: "Contraseña nueva", autocompletar: "new-password" },
  { nombre: "repetida", etiqueta: "Repite la contraseña nueva", autocompletar: "new-password" },
] as const;

type NombreCampo = (typeof CAMPOS)[number]["nombre"];

function IconoOjo({ visible }: { visible: boolean }) {
  return visible ? (
    <svg viewBox="0 0 20 20" width="18" height="18" fill="none" aria-hidden="true">
      <path
        d="M2.5 10s2.8-5 7.5-5 7.5 5 7.5 5-2.8 5-7.5 5-7.5-5-7.5-5Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <circle cx="10" cy="10" r="2.2" stroke="currentColor" strokeWidth="1.5" />
      <path d="m3.2 3.2 13.6 13.6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  ) : (
    <svg viewBox="0 0 20 20" width="18" height="18" fill="none" aria-hidden="true">
      <path
        d="M2.5 10s2.8-5 7.5-5 7.5 5 7.5 5-2.8 5-7.5 5-7.5-5-7.5-5Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <circle cx="10" cy="10" r="2.2" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

export function FormularioDeContrasena() {
  const [problema, setProblema] = useState<Problema>();
  const [guardada, setGuardada] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [visibles, setVisibles] = useState<Record<NombreCampo, boolean>>({
    actual: false,
    nueva: false,
    repetida: false,
  });

  function alternarVisibilidad(nombre: NombreCampo) {
    setVisibles((anterior) => ({ ...anterior, [nombre]: !anterior[nombre] }));
  }

  async function guardar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const formulario = evento.currentTarget;
    const { actual, nueva, repetida } = Object.fromEntries(new FormData(formulario));

    setGuardada(false);
    // Solo la pantalla puede notarlo, y un error al escribirla dejaría fuera a su dueño.
    if (nueva !== repetida) {
      setProblema({
        mensaje: "Las contraseñas nuevas no coinciden.",
        campos: { repetida: "Escribe la misma contraseña." },
      });
      return;
    }

    setEnviando(true);
    setProblema(undefined);
    const respuesta = await enviar("PUT", "/api/panel/contrasena", { actual, nueva }).catch(
      () => null,
    );
    setEnviando(false);

    if (!respuesta?.ok) {
      setProblema(await leerProblema(respuesta, "Revisa los datos e intenta de nuevo."));
      return;
    }
    formulario.reset();
    setVisibles({ actual: false, nueva: false, repetida: false });
    setGuardada(true);
  }

  // Con "post", las contraseñas no terminan en la URL si se envía antes de que cargue JavaScript.
  return (
    <form method="post" onSubmit={guardar} noValidate className={estilos.formulario}>
      {CAMPOS.map(({ nombre, etiqueta, autocompletar }) => {
        const error = problema?.campos[nombre];
        const visible = visibles[nombre];
        return (
          <div key={nombre} className={estilos.campo}>
            <label htmlFor={nombre}>{etiqueta}</label>
            <div className={estilos.campoContrasena}>
              <input
                id={nombre}
                name={nombre}
                type={visible ? "text" : "password"}
                autoComplete={autocompletar}
                maxLength={128}
                required
                className={estilos.entradaContrasena}
                aria-invalid={error ? true : undefined}
                aria-describedby={error && `error-${nombre}`}
              />
              <button
                type="button"
                className={estilos.botonOjo}
                onClick={() => alternarVisibilidad(nombre)}
                aria-label={`${visible ? "Ocultar" : "Mostrar"} ${etiqueta.toLowerCase()}`}
              >
                <IconoOjo visible={visible} />
              </button>
            </div>
            {error && (
              <p id={`error-${nombre}`} className={estilos.errorCampo}>
                {error}
              </p>
            )}
          </div>
        );
      })}

      <button type="submit" disabled={enviando} className={estilos.botonPrincipal}>
        {enviando ? "Guardando..." : "Cambiar contraseña"}
      </button>
      <p role="status" className={estilos.aviso}>
        {guardada && "Contraseña cambiada. Tus sesiones en otros equipos se cerraron."}
      </p>
      {problema && (
        <p role="alert" className={estilos.alertaError}>
          {problema.mensaje}
        </p>
      )}
    </form>
  );
}
