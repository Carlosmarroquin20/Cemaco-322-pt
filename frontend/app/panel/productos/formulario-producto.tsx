"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { enviar, leerProblema, type Problema } from "../enviar";
import type { Producto } from "../producto";
import { Campo } from "./campo";
import estilos from "./formulario-producto.module.css";
import { type Errores, revisar } from "./revisar";

/** Crea un producto o, si recibe uno, lo edita. */
export function FormularioProducto({ inicial }: { inicial?: Producto }) {
  const router = useRouter();
  const [producto, setProducto] = useState(inicial);
  const [errores, setErrores] = useState<Errores>({});
  const [mensaje, setMensaje] = useState<string>();
  const [estado, setEstado] = useState<"editando" | "guardando" | "guardado">("editando");

  function revisarCampo(evento: FormEvent<HTMLFormElement>) {
    const { name, value } = evento.target as HTMLInputElement | HTMLTextAreaElement;
    setErrores(({ [name]: _, ...otros }) => ({ ...otros, ...revisar({ [name]: value }) }));
    setMensaje(undefined);
    setEstado((actual) => (actual === "guardado" ? "editando" : actual));
  }

  function rechazar(formulario: HTMLFormElement, problema: Problema) {
    setErrores(problema.campos);
    setMensaje(problema.mensaje);
    setEstado("editando");
    enfocarPrimerError(formulario, problema.campos);
  }

  async function guardar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const formulario = evento.currentTarget;
    const datos = Object.fromEntries(new FormData(formulario)) as Record<string, string>;

    const campos = revisar(datos);
    if (Object.keys(campos).length > 0) {
      rechazar(formulario, { mensaje: "Revisa los campos marcados.", campos });
      return;
    }

    const cuerpo = { ...datos, precio: Number(datos.precio), inventario: Number(datos.inventario) };
    setErrores({});
    setMensaje(undefined);
    setEstado("guardando");

    const respuesta = await (producto
      ? enviar("PUT", `/api/panel/productos/${producto.id}?version=${producto.version}`, cuerpo)
      : enviar("POST", "/api/panel/productos", cuerpo)
    ).catch(() => null);

    if (!respuesta?.ok) {
      rechazar(formulario, await leerProblema(respuesta, "No se pudo guardar. Revisa los datos."));
      return;
    }

    const guardado: Producto = await respuesta.json();
    if (producto) {
      setProducto(guardado);
      setEstado("guardado");
    } else {
      // Reemplaza la dirección para que el botón Atrás no vuelva al formulario vacío.
      router.replace(`/panel/productos/${guardado.id}`);
    }
    // La lista que el navegador guarda en memoria ya no está al día.
    router.refresh();
  }

  // noValidate: los avisos del navegador salen de uno en uno y en su propio idioma.
  // onInput y no onChange: React no avisa si se escribe algo que no es un número, como "-".
  // Sin autocompletar, recargar la página trae los datos guardados y no los que estaban escritos.
  return (
    <form
      className={estilos.formulario}
      noValidate
      autoComplete="off"
      onSubmit={guardar}
      onInput={revisarCampo}
    >
      <Campo nombre="nombre" etiqueta="Nombre" valor={producto?.nombre} error={errores.nombre} />
      <Campo
        nombre="descripcion"
        etiqueta="Descripción"
        valor={producto?.descripcion}
        error={errores.descripcion}
        tipo="parrafo"
      />
      <div className={estilos.fila}>
        <Campo
          nombre="precio"
          etiqueta="Precio en quetzales"
          valor={producto?.precio.toFixed(2)}
          error={errores.precio}
          tipo="numero"
        />
        <Campo
          nombre="inventario"
          etiqueta="Inventario"
          valor={producto?.inventario}
          error={errores.inventario}
          tipo="numero"
        />
        <Campo nombre="sku" etiqueta="SKU" valor={producto?.sku} error={errores.sku} />
      </div>
      {mensaje && <p role="alert">{mensaje}</p>}
      <div className={estilos.acciones}>
        <button type="submit" disabled={estado === "guardando"}>
          {estado === "guardando" ? "Guardando..." : "Guardar"}
        </button>
        <p role="status">{estado === "guardado" && "Cambios guardados."}</p>
      </div>
    </form>
  );
}

function enfocarPrimerError(formulario: HTMLFormElement, errores: Errores) {
  const primero = [...formulario.elements].find(
    (elemento) => (elemento.getAttribute("name") ?? "") in errores,
  );
  if (primero instanceof HTMLElement) primero.focus();
}
