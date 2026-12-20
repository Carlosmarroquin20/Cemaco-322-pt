"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { type FocusEvent, type KeyboardEvent, type MouseEvent, useRef, useState } from "react";
import type { Pagina } from "../paginacion";
import { formatearPrecio } from "../precio";
import estilos from "./buscador.module.css";
import { borrarRecientes, guardarReciente, leerRecientes } from "./busquedas-recientes";
import type { ProductoDeTienda } from "./consultar-productos";
import { IconoLupa, IconoReloj } from "./iconos";

const MAXIMAS = 5;
/** Sin esta espera se consultaría la API por cada letra. */
const ESPERA_MS = 250;

/** Un formulario normal: funciona sin las sugerencias y la búsqueda queda en la dirección. */
export function Buscador() {
  const buscado = useSearchParams().get("buscar") ?? "";
  const [sugerencias, setSugerencias] = useState<ProductoDeTienda[]>([]);
  const [recientes, setRecientes] = useState<string[]>([]);
  const campo = useRef<HTMLInputElement>(null);
  const consulta = useRef<AbortController>(null);

  function cerrar() {
    consulta.current?.abort();
    setSugerencias([]);
    setRecientes([]);
  }

  /** Solo con el campo vacío: al escribir, ese lugar es de las sugerencias. */
  function mostrarRecientes(texto: string) {
    setRecientes(texto.trim() ? [] : leerRecientes());
  }

  async function sugerir(texto: string) {
    // Cancela la anterior: si llegara después, mostraría sugerencias de un texto que ya cambió.
    consulta.current?.abort();
    consulta.current = new AbortController();
    const { signal } = consulta.current;
    if (texto.trim().length < 2) return setSugerencias([]);

    await new Promise((seguir) => setTimeout(seguir, ESPERA_MS));
    if (signal.aborted) return;

    // Si falla no se avisa: la búsqueda completa sigue funcionando.
    const pagina: Pagina<ProductoDeTienda> | null = await fetch(
      `/api/productos?${new URLSearchParams({ buscar: texto })}`,
      { signal },
    )
      .then((respuesta) => (respuesta.ok ? respuesta.json() : null))
      .catch(() => null);
    if (!signal.aborted) setSugerencias(pagina?.elementos.slice(0, MAXIMAS) ?? []);
  }

  /** Lo que tenía el foco desaparece: sin esto se perdería el lugar en la página. */
  function volverAlCampo() {
    campo.current?.focus();
    cerrar();
  }

  function usarTeclado(evento: KeyboardEvent<HTMLElement>) {
    if (evento.key === "Escape") volverAlCampo();
    if (evento.key !== "ArrowDown" && evento.key !== "ArrowUp") return;

    const paradas = [
      ...evento.currentTarget.querySelectorAll<HTMLElement>("input, ul a, ul button"),
    ];
    const actual = paradas.indexOf(document.activeElement as HTMLElement);
    paradas[actual + (evento.key === "ArrowDown" ? 1 : -1)]?.focus();
    // Si no, las flechas también moverían la página.
    evento.preventDefault();
  }

  function cerrarAlSalir(evento: FocusEvent<HTMLElement>) {
    if (!evento.currentTarget.contains(evento.relatedTarget)) cerrar();
  }

  // En Safari, tocar un enlace o un botón no le da el foco: la lista se cerraría antes del clic.
  const conservarFoco = (evento: MouseEvent) => evento.preventDefault();

  return (
    <search className={estilos.buscador} onKeyDown={usarTeclado} onBlur={cerrarAlSalir}>
      <form
        action="/productos"
        autoComplete="off"
        className={estilos.formulario}
        onSubmit={() => guardarReciente(campo.current?.value ?? "")}
      >
        {/* Con key, al ir a otra página muestra lo que se busca en ella. */}
        <input
          key={buscado}
          ref={campo}
          type="search"
          name="buscar"
          aria-label="Buscar productos"
          placeholder="¿Qué estás buscando?"
          required
          maxLength={100}
          defaultValue={buscado}
          className={estilos.entrada}
          onFocus={(evento) => mostrarRecientes(evento.currentTarget.value)}
          onInput={(evento) => {
            mostrarRecientes(evento.currentTarget.value);
            sugerir(evento.currentTarget.value);
          }}
        />
        <button type="submit" aria-label="Buscar" className={estilos.boton}>
          <IconoLupa />
        </button>
      </form>

      {sugerencias.length > 0 && (
        <ul aria-label="Sugerencias" className={estilos.sugerencias} onMouseDown={conservarFoco}>
          {sugerencias.map(({ id, nombre, precio, imagen }) => (
            <li key={id}>
              <Link
                href={`/productos/${id}`}
                prefetch={false}
                className={estilos.sugerencia}
                onClick={cerrar}
              >
                {/* biome-ignore lint/performance/noImgElement: la misma razón que en la tarjeta de un producto. */}
                <img
                  src={`/api/productos/${id}/imagenes/${imagen}?miniatura=true`}
                  alt=""
                  width={44}
                  height={44}
                />
                <span className={estilos.nombre}>{nombre}</span>
                <span className={estilos.precio}>{formatearPrecio(precio)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {recientes.length > 0 && (
        <ul
          aria-label="Búsquedas recientes"
          className={estilos.sugerencias}
          onMouseDown={conservarFoco}
        >
          {recientes.map((texto) => (
            <li key={texto}>
              <Link
                href={`/productos?${new URLSearchParams({ buscar: texto })}`}
                prefetch={false}
                className={estilos.sugerencia}
                onClick={() => {
                  guardarReciente(texto);
                  cerrar();
                }}
              >
                <IconoReloj className={estilos.reloj} />
                <span className={estilos.nombre}>{texto}</span>
              </Link>
            </li>
          ))}
          <li>
            <button
              type="button"
              className={estilos.borrar}
              onClick={() => {
                borrarRecientes();
                volverAlCampo();
              }}
            >
              Borrar búsquedas recientes
            </button>
          </li>
        </ul>
      )}
      {/* Quien usa un lector de pantalla no ve aparecer la lista. */}
      <p role="status" className={estilos.aviso}>
        {sugerencias.length > 0 && `Sugerencias: ${sugerencias.length}. Usa las flechas.`}
        {recientes.length > 0 && `Búsquedas recientes: ${recientes.length}. Usa las flechas.`}
      </p>
    </search>
  );
}
