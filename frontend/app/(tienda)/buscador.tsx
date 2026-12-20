"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { type FocusEvent, type KeyboardEvent, type MouseEvent, useRef, useState } from "react";
import type { Pagina } from "../paginacion";
import { formatearPrecio } from "../precio";
import estilos from "./buscador.module.css";
import { borrarRecientes, guardarReciente, leerRecientes } from "./busquedas-recientes";
import type { ProductoDeTienda } from "./consultar-productos";
import { IconoLupa } from "./iconos";

const MAXIMAS = 5;
/** Sin esta espera se consultaría la API por cada letra. */
const ESPERA_MS = 250;
/** Solo de referencia visual en el desplegable, como en cemaco.com. */
const POPULARES = ["Ollas de presión", "Sartenes", "Baterías de cocina", "Cafeteras", "Vajillas"];

function IconoTendencia({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 18 12"
      width="16"
      height="11"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M1.5 10.5 6.5 5.5 9.8 8.5 16.5 1.8m0 0h-4.3m4.3 0v4.3"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Un formulario normal: funciona sin las sugerencias y la búsqueda queda en la dirección. */
export function Buscador() {
  const buscado = useSearchParams().get("buscar") ?? "";
  const [sugerencias, setSugerencias] = useState<ProductoDeTienda[]>([]);
  const [recientes, setRecientes] = useState<string[]>([]);
  const [mostrarPanelVacio, setMostrarPanelVacio] = useState(false);
  const campo = useRef<HTMLInputElement>(null);
  const consulta = useRef<AbortController>(null);

  function cerrar() {
    consulta.current?.abort();
    setSugerencias([]);
    setRecientes([]);
    setMostrarPanelVacio(false);
  }

  /** Solo con el campo vacío: al escribir, ese lugar es de las sugerencias. */
  function mostrarRecientes(texto: string) {
    const vacio = !texto.trim();
    setMostrarPanelVacio(vacio);
    setRecientes(vacio ? leerRecientes().slice(0, MAXIMAS) : []);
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
          autoComplete="off"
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
        <div className={estilos.panel}>
          <p className={estilos.tituloPanel}>Productos sugeridos</p>
          <ul
            aria-label="Sugerencias"
            className={estilos.listaSugerencias}
            onMouseDown={conservarFoco}
          >
            {sugerencias.map(({ id, nombre, precio, imagen }) => (
              <li key={id}>
                <Link
                  href={`/productos/${id}`}
                  prefetch={false}
                  className={estilos.sugerencia}
                  onClick={cerrar}
                >
                  <span className={estilos.marcoMiniatura}>
                    {/* biome-ignore lint/performance/noImgElement: la misma razón que en la tarjeta de un producto. */}
                    <img
                      src={`/api/productos/${id}/imagenes/${imagen}?miniatura=true`}
                      alt=""
                      width={44}
                      height={44}
                    />
                  </span>
                  <span className={estilos.nombre}>{nombre}</span>
                  <span className={estilos.precio}>{formatearPrecio(precio)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
      {mostrarPanelVacio && (
        <div className={estilos.panelRecientes}>
          {recientes.length > 0 && (
            <div className={estilos.bloqueRecientes}>
              <p className={estilos.tituloRecientes}>Búsquedas recientes</p>
              <ul
                aria-label="Búsquedas recientes"
                className={estilos.listaRecientes}
                onMouseDown={conservarFoco}
              >
                {recientes.map((texto) => (
                  <li key={texto}>
                    <Link
                      href={`/productos?${new URLSearchParams({ buscar: texto })}`}
                      prefetch={false}
                      className={estilos.chipReciente}
                      onClick={() => {
                        guardarReciente(texto);
                        cerrar();
                      }}
                    >
                      <span className={estilos.textoChip}>{texto}</span>
                    </Link>
                  </li>
                ))}
                <li className={estilos.itemBorrar}>
                  <button
                    type="button"
                    aria-label="Borrar búsquedas recientes"
                    className={estilos.borrar}
                    onClick={() => {
                      borrarRecientes();
                      volverAlCampo();
                    }}
                  >
                    Borrar
                  </button>
                </li>
              </ul>
            </div>
          )}

          <div className={recientes.length > 0 ? estilos.bloquePopularesConSeparacion : undefined}>
            <p className={estilos.tituloPopulares}>Búsquedas populares</p>
            <ul aria-label="Búsquedas populares" className={estilos.listaPopulares}>
              {POPULARES.map((termino) => (
                <li key={termino} className={estilos.itemPopular}>
                  <span className={estilos.chipPopular}>{termino}</span>
                  <IconoTendencia className={estilos.iconoTendencia} />
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
      {/* Quien usa un lector de pantalla no ve aparecer la lista. */}
      <p role="status" className={estilos.aviso}>
        {sugerencias.length > 0 && `Sugerencias: ${sugerencias.length}. Usa las flechas.`}
        {recientes.length > 0 && `Búsquedas recientes: ${recientes.length}. Usa las flechas.`}
      </p>
    </search>
  );
}
