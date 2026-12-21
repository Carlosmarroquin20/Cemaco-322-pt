"use client";

import Link from "next/link";
import { type FormEvent, useState } from "react";
import { type Categoria, nombresPorId } from "../../categorias";
import type { Problema } from "../../enviar";
import { IconoAlerta } from "../iconos-panel";
import type { Producto } from "../producto";
import { Campo } from "./campo";
import estilos from "./formulario-producto.module.css";
import { type Errores, revisar } from "./revisar";

type Props = {
  categorias: Categoria[];
  producto?: Producto;
  /** Hay otro cambio en curso, como una imagen que se está subiendo. */
  ocupado?: boolean;
  guardar: (datos: unknown) => Promise<Problema | undefined>;
};

/** Revisa y muestra los errores. Quien lo usa decide si guardar es crear o editar. */
export function FormularioProducto({ categorias, producto, ocupado = false, guardar }: Props) {
  const [errores, setErrores] = useState<Errores>({});
  const [mensaje, setMensaje] = useState<string>();
  const [estado, setEstado] = useState<"editando" | "guardando" | "guardado">("editando");
  const [generarSku, setGenerarSku] = useState(false);

  function revisarCampo(evento: FormEvent<HTMLFormElement>) {
    const { name, value } = evento.target as
      | HTMLInputElement
      | HTMLTextAreaElement
      | HTMLSelectElement;
    setErrores(({ [name]: _, ...otros }) => ({ ...otros, ...revisar({ [name]: value }) }));
    setMensaje(undefined);
    setEstado((actual) => (actual === "guardado" ? "editando" : actual));
  }

  function alternarSku() {
    setGenerarSku(!generarSku);
    setErrores(({ sku: _, ...otros }) => otros);
  }

  function rechazar(formulario: HTMLFormElement, problema: Problema) {
    setErrores(problema.campos);
    setMensaje(problema.mensaje);
    setEstado("editando");
    enfocarPrimerError(formulario, problema.campos);
  }

  async function enviarFormulario(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const formulario = evento.currentTarget;
    const datos = Object.fromEntries(new FormData(formulario)) as Record<string, string>;

    const campos = revisar(datos);
    if (Object.keys(campos).length > 0) {
      rechazar(formulario, { mensaje: "Revisa los campos marcados.", campos });
      return;
    }

    setErrores({});
    setMensaje(undefined);
    setEstado("guardando");
    const problema = await guardar({
      ...datos,
      precio: Number(datos.precio),
      inventario: Number(datos.inventario),
      // Un campo bloqueado no viene en los datos. Nulo le pide a la API que lo genere.
      sku: datos.sku ?? null,
    });

    if (problema) rechazar(formulario, problema);
    // Al crear sigue ocupado hasta que se abre la página del producto.
    else if (producto) {
      setEstado("guardado");
      setGenerarSku(false);
    }
  }

  // noValidate: los avisos del navegador salen de uno en uno y en su propio idioma.
  // onInput y no onChange: React no avisa si se escribe algo que no es un número, como "-".
  // Sin autocompletar, recargar la página trae los datos guardados y no los que estaban escritos.
  return (
    <form
      className={estilos.formulario}
      noValidate
      autoComplete="off"
      onSubmit={enviarFormulario}
      onInput={revisarCampo}
    >
      <section className={estilos.tarjeta} aria-labelledby="titulo-info-general">
        <h2 id="titulo-info-general" className={estilos.tituloSeccion}>
          Información general
        </h2>
        <div className={estilos.grupoCampos}>
          <Campo
            nombre="nombre"
            etiqueta="Nombre"
            valor={producto?.nombre}
            error={errores.nombre}
            ejemplo="Ej. Sartén antiadherente de 26 cm"
          />
          <Campo
            nombre="descripcion"
            etiqueta="Descripción"
            valor={producto?.descripcion}
            error={errores.descripcion}
            tipo="parrafo"
            ejemplo="Describe materiales, medidas o usos principales del producto"
          />
          <Campo
            nombre="categoriaId"
            etiqueta="Categoría"
            valor={producto?.categoriaId}
            error={errores.categoriaId}
            opciones={nombresPorId(categorias)}
          />
        </div>
      </section>

      <section className={estilos.tarjeta} aria-labelledby="titulo-precio-inventario">
        <h2 id="titulo-precio-inventario" className={estilos.tituloSeccion}>
          Precio e inventario
        </h2>
        <div className={estilos.grupoCampos}>
          <div className={estilos.fila}>
            <Campo
              nombre="precio"
              etiqueta="Precio en quetzales"
              valor={producto?.precio.toFixed(2)}
              error={errores.precio}
              tipo="numero"
              prefijo="Q"
              ejemplo="0.00"
            />
            <Campo
              nombre="inventario"
              etiqueta="Inventario"
              valor={producto?.inventario}
              error={errores.inventario}
              tipo="numero"
              ejemplo="0"
            />
            {/* Con key, después de guardar muestra el SKU que generó la API. */}
            <Campo
              key={producto?.sku}
              nombre="sku"
              etiqueta="SKU"
              valor={producto?.sku}
              error={errores.sku}
              bloqueado={generarSku}
              ejemplo="Ej. SAR-26"
            />
          </div>

          <div className={estilos.cajaSku}>
            <label className={estilos.interruptor}>
              <input
                type="checkbox"
                checked={generarSku}
                onChange={alternarSku}
                aria-describedby="generar-sku-ayuda"
              />
              Generar SKU automáticamente
            </label>
            <p id="generar-sku-ayuda" className={estilos.ayuda}>
              {generarSku &&
                (producto
                  ? `Al guardar, un SKU nuevo reemplazará a ${producto.sku}.`
                  : "Se asignará al guardar.")}
            </p>
          </div>
        </div>
      </section>

      <div className={estilos.barraAcciones}>
        <div className={estilos.mensajes}>
          {mensaje && (
            <p role="alert" className={estilos.alerta}>
              <IconoAlerta className={estilos.iconoAlerta} />
              <span>{mensaje}</span>
            </p>
          )}
          <p role="status" className={estado === "guardado" ? estilos.exito : estilos.estadoVacio}>
            {estado === "guardado" && "Cambios guardados."}
          </p>
        </div>

        <div className={estilos.acciones}>
          {!producto && (
            <Link href="/panel" className={estilos.botonCancelar}>
              Cancelar
            </Link>
          )}
          <button
            type="submit"
            disabled={ocupado || estado === "guardando"}
            className={estilos.botonGuardar}
          >
            {estado === "guardando" ? "Guardando..." : "Guardar"}
          </button>
        </div>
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
