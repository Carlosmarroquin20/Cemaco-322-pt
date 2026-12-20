"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useId, useState } from "react";
import type { Categoria } from "../../categorias";
import { enviar, leerProblema } from "../enviar";
import estilos from "./categorias.module.css";

/** Sin categoría, crea una nueva. Con ella, le cambia el nombre. */
export function FormularioCategoria({ categoria }: { categoria?: Categoria }) {
  const router = useRouter();
  const id = useId();
  const [error, setError] = useState<string>();
  const [estado, setEstado] = useState<"editando" | "guardando" | "guardado">("editando");

  async function guardar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const formulario = evento.currentTarget;
    const nombre = new FormData(formulario).get("nombre");

    setEstado("guardando");
    setError(undefined);
    const respuesta = await (categoria
      ? enviar("PUT", `/api/panel/categorias/${categoria.id}`, { nombre })
      : enviar("POST", "/api/panel/categorias", { nombre })
    ).catch(() => null);

    if (!respuesta?.ok) {
      const problema = await leerProblema(respuesta, "No se pudo guardar. Intenta de nuevo.");
      setError(problema.campos.nombre ?? problema.mensaje);
      setEstado("editando");
      return;
    }

    if (!categoria) formulario.reset();
    setEstado("guardado");
    router.refresh();
  }

  return (
    <form className={estilos.formulario} noValidate autoComplete="off" onSubmit={guardar}>
      <input
        name="nombre"
        defaultValue={categoria?.nombre}
        maxLength={50}
        placeholder={categoria ? undefined : "Categoría nueva"}
        aria-label={categoria ? `Nombre de ${categoria.nombre}` : "Nombre de la categoría nueva"}
        aria-invalid={error !== undefined}
        aria-describedby={error && id}
        onInput={() => {
          setError(undefined);
          setEstado("editando");
        }}
      />
      <button
        type="submit"
        disabled={estado === "guardando"}
        aria-label={categoria && `Guardar ${categoria.nombre}`}
      >
        {categoria ? "Guardar" : "Agregar"}
      </button>
      <p role="status" className={estilos.estado}>
        {estado === "guardado" && (categoria ? "Nombre guardado." : "Categoría agregada.")}
      </p>
      {error && (
        <p id={id} role="alert" className={estilos.error}>
          {error}
        </p>
      )}
    </form>
  );
}
