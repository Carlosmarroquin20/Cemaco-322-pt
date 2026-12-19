import { type ChangeEvent, useState } from "react";
import type { Metodo, Problema } from "../enviar";
import { ImagenDeProducto } from "../imagen-de-producto";
import type { Producto } from "../producto";
import estilos from "./imagenes-de-producto.module.css";

const pesoMaximo = 5 * 1024 * 1024;

type Props = {
  producto: Producto;
  ocupado: boolean;
  cambiar: (metodo: Metodo, ruta: string, cuerpo?: unknown) => Promise<Problema | undefined>;
};

/** Cada acción se guarda al momento, sin pasar por el botón Guardar del formulario. */
export function ImagenesDeProducto({ producto, ocupado, cambiar }: Props) {
  const [mensaje, setMensaje] = useState<string>();
  const { imagenes, nombre } = producto;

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

  const mover = (imagen: string, destino: number) =>
    intentar(
      "PUT",
      "/imagenes",
      imagenes.filter((otra) => otra !== imagen).toSpliced(destino, 0, imagen),
    );

  function quitar(imagen: string) {
    if (confirm("¿Quitar esta imagen? No se puede deshacer."))
      intentar("DELETE", `/imagenes/${imagen}`);
  }

  return (
    <section className={estilos.seccion} aria-labelledby="titulo-imagenes">
      <h2 id="titulo-imagenes">Imágenes</h2>
      <p>La primera es la principal. Hasta 6 imágenes JPG, PNG o WebP, de 5 MB cada una.</p>
      <ol className={estilos.lista}>
        {imagenes.map((imagen, indice) => {
          const numero = `la imagen ${indice + 1}`;
          return (
            <li key={imagen}>
              <ImagenDeProducto
                producto={producto.id}
                imagen={imagen}
                alt={`${nombre}, imagen ${indice + 1}`}
                lado={160}
              />
              <button
                type="button"
                aria-label={`Mover antes ${numero}`}
                disabled={ocupado || indice === 0}
                onClick={() => mover(imagen, indice - 1)}
              >
                Antes
              </button>
              <button
                type="button"
                aria-label={`Mover después ${numero}`}
                disabled={ocupado || indice === imagenes.length - 1}
                onClick={() => mover(imagen, indice + 1)}
              >
                Después
              </button>
              <button
                type="button"
                aria-label={`Quitar ${numero}`}
                disabled={ocupado}
                onClick={() => quitar(imagen)}
              >
                Quitar
              </button>
            </li>
          );
        })}
      </ol>
      <label htmlFor="imagen-nueva">Agregar imagen</label>
      <input
        id="imagen-nueva"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        disabled={ocupado}
        onChange={agregar}
      />
      <p role="status">{ocupado && "Guardando..."}</p>
      {mensaje && <p role="alert">{mensaje}</p>}
    </section>
  );
}
