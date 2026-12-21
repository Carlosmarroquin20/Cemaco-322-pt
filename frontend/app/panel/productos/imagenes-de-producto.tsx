import { type ChangeEvent, useEffect, useId, useRef, useState } from "react";
import type { Metodo, Problema } from "../../enviar";
import { ImagenDeProducto } from "../imagen-de-producto";
import type { Producto } from "../producto";
import estilos from "./imagenes-de-producto.module.css";

const pesoMaximo = 5 * 1024 * 1024;
const maximoDeImagenes = 6;

type Props = {
  producto: Producto;
  ocupado: boolean;
  cambiar: (metodo: Metodo, ruta: string, cuerpo?: unknown) => Promise<Problema | undefined>;
};

/** Cada acción se guarda al momento, sin pasar por el botón Guardar del formulario. */
export function ImagenesDeProducto({ producto, ocupado, cambiar }: Props) {
  const idDialogo = useId();
  const dialogo = useRef<HTMLDialogElement>(null);
  const listaRef = useRef<HTMLOListElement>(null);
  const focoTrasMover = useRef<{ imagen: string; direccion: "antes" | "despues" } | null>(null);
  const [mensaje, setMensaje] = useState<string>();
  const [pendiente, setPendiente] = useState<{ imagen: string; numero: number } | null>(null);
  const { imagenes, nombre } = producto;
  const lleno = imagenes.length >= maximoDeImagenes;

  // Al bloquear el botón mientras guarda, quien navega con teclado pierde el lugar: se devuelve al terminar.
  useEffect(() => {
    if (ocupado || !focoTrasMover.current || !listaRef.current) return;
    const { imagen, direccion } = focoTrasMover.current;
    focoTrasMover.current = null;
    const otra = direccion === "antes" ? "despues" : "antes";
    const selector = (dir: "antes" | "despues") =>
      `button[data-imagen="${imagen}"][data-direccion="${dir}"]:not(:disabled)`;
    const destino =
      listaRef.current.querySelector<HTMLButtonElement>(selector(direccion)) ??
      listaRef.current.querySelector<HTMLButtonElement>(selector(otra));
    destino?.focus();
  }, [ocupado]);

  async function intentar(...cambio: Parameters<typeof cambiar>) {
    setMensaje(undefined);
    setMensaje((await cambiar(...cambio))?.mensaje);
  }

  async function agregar(evento: ChangeEvent<HTMLInputElement>) {
    const campo = evento.currentTarget;
    const archivo = campo.files?.[0];
    if (!archivo) return;

    // Con un archivo más grande la API corta la conexión, y no habría forma de explicar el motivo.
    if (archivo.size > pesoMaximo) setMensaje("La imagen pesa más de 5 MB.");
    else await intentar("POST", "/imagenes", archivo);

    // Permite volver a elegir el mismo archivo.
    campo.value = "";
  }

  const mover = (imagen: string, destino: number, direccion: "antes" | "despues") => {
    focoTrasMover.current = { imagen, direccion };
    return intentar(
      "PUT",
      "/imagenes",
      imagenes.filter((otra) => otra !== imagen).toSpliced(destino, 0, imagen),
    );
  };

  function pedirConfirmacion(imagen: string, numero: number) {
    setPendiente({ imagen, numero });
    dialogo.current?.showModal();
  }

  function cancelarQuitar() {
    dialogo.current?.close();
    setPendiente(null);
  }

  async function confirmarQuitar() {
    if (!pendiente) return;
    const { imagen } = pendiente;
    dialogo.current?.close();
    setPendiente(null);
    await intentar("DELETE", `/imagenes/${imagen}`);
  }

  return (
    <section className={estilos.seccion} aria-labelledby="titulo-imagenes">
      <div className={estilos.cabecera}>
        <h2 id="titulo-imagenes">Imágenes</h2>
        <span className={estilos.contador}>
          {imagenes.length} / {maximoDeImagenes}
        </span>
      </div>
      <p className={estilos.descripcion}>
        La primera es la principal. Hasta 6 imágenes JPG, PNG o WebP, de 5 MB cada una.
      </p>

      <div className={estilos.zonaSubida} data-bloqueado={ocupado || lleno ? "true" : undefined}>
        <input
          id="imagen-nueva"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          disabled={ocupado || lleno}
          onChange={agregar}
          className={estilos.entradaArchivo}
        />
        <label htmlFor="imagen-nueva" className={estilos.etiquetaSubida}>
          <svg
            viewBox="0 0 24 24"
            width="28"
            height="28"
            fill="none"
            aria-hidden="true"
            className={estilos.iconoSubida}
          >
            <path
              d="M12 16V7m0 0-3.5 3.5M12 7l3.5 3.5"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M7 18.5h10a4 4 0 0 0 .8-7.9A5.5 5.5 0 0 0 7.2 9.4 3.5 3.5 0 0 0 7 18.5Z"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
          </svg>
          <span>Agregar imagen</span>
        </label>
        <p className={estilos.ayudaSubida}>
          {lleno
            ? "Llegaste al máximo de 6 imágenes. Quita una para subir otra."
            : "Haz clic para elegir un archivo (JPG, PNG o WebP)"}
        </p>
      </div>

      {/* Siempre el mismo elemento: un lector de pantalla solo avisa si cambia el texto de uno que ya estaba. */}
      <p role="status" className={ocupado ? estilos.guardando : estilos.estadoVacio}>
        {ocupado && "Guardando..."}
      </p>
      {mensaje && (
        <p role="alert" className={estilos.alerta}>
          {mensaje}
        </p>
      )}

      {imagenes.length > 0 && (
        <ol ref={listaRef} className={estilos.lista}>
          {imagenes.map((imagen, indice) => {
            const numero = `la imagen ${indice + 1}`;
            return (
              <li key={imagen} className={estilos.tarjetaImagen}>
                <div className={estilos.marcoFoto}>
                  {indice === 0 && <span className={estilos.insigniaPrincipal}>Principal</span>}
                  <ImagenDeProducto
                    producto={producto.id}
                    imagen={imagen}
                    alt={`${nombre}, imagen ${indice + 1}`}
                    lado={160}
                  />
                </div>
                <div className={estilos.controlesOrden}>
                  <button
                    type="button"
                    aria-label={`Mover antes ${numero}`}
                    data-imagen={imagen}
                    data-direccion="antes"
                    disabled={ocupado || indice === 0}
                    onClick={() => mover(imagen, indice - 1, "antes")}
                    className={estilos.botonOrden}
                  >
                    Antes
                  </button>
                  <button
                    type="button"
                    aria-label={`Mover después ${numero}`}
                    data-imagen={imagen}
                    data-direccion="despues"
                    disabled={ocupado || indice === imagenes.length - 1}
                    onClick={() => mover(imagen, indice + 1, "despues")}
                    className={estilos.botonOrden}
                  >
                    Después
                  </button>
                </div>
                <button
                  type="button"
                  aria-label={`Quitar ${numero}`}
                  disabled={ocupado}
                  onClick={() => pedirConfirmacion(imagen, indice + 1)}
                  className={estilos.botonQuitar}
                >
                  Quitar
                </button>
              </li>
            );
          })}
        </ol>
      )}

      <dialog
        ref={dialogo}
        className={estilos.dialogo}
        aria-labelledby={idDialogo}
        onCancel={() => setPendiente(null)}
      >
        <h3 id={idDialogo}>¿Quitar la imagen {pendiente?.numero ?? ""}?</h3>
        <p>Esta acción no se puede deshacer.</p>
        <div className={estilos.accionesDialogo}>
          <button type="button" className={estilos.botonCancelar} onClick={cancelarQuitar}>
            Cancelar
          </button>
          <button
            type="button"
            className={estilos.botonConfirmar}
            disabled={ocupado}
            onClick={confirmarQuitar}
          >
            Sí, quitar
          </button>
        </div>
      </dialog>
    </section>
  );
}
