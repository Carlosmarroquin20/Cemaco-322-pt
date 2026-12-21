"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Categoria } from "../../categorias";
import { enviar, leerProblema, type Metodo } from "../../enviar";
import { describirPublicacion, type Producto } from "../producto";
import estilos from "./editar-producto.module.css";
import { FormularioProducto } from "./formulario-producto";
import { ImagenesDeProducto } from "./imagenes-de-producto";

type Props = { inicial: Producto; categorias: Categoria[] };

export function EditarProducto({ inicial, categorias }: Props) {
  const router = useRouter();
  const [producto, setProducto] = useState(inicial);
  const [ocupado, setOcupado] = useState(false);

  // Los datos y las imágenes comparten la versión: cada cambio necesita la que devolvió el anterior, y por
  // eso se hacen de uno en uno.
  async function cambiar(metodo: Metodo, ruta: string, cuerpo?: unknown) {
    setOcupado(true);
    const respuesta = await enviar(
      metodo,
      `/api/panel/productos/${producto.id}${ruta}?version=${producto.version}`,
      cuerpo,
    ).catch(() => null);

    const problema = respuesta?.ok
      ? undefined
      : await leerProblema(respuesta, "No se pudo guardar. Intenta de nuevo.");
    if (respuesta?.ok) {
      setProducto(await respuesta.json());
      // La lista que el navegador guarda en memoria ya no está al día.
      router.refresh();
    }
    setOcupado(false);
    return problema;
  }

  const estadoClase = producto.visibleEnTienda
    ? estilos.estadoPublicado
    : producto.inventarioBajo
      ? estilos.estadoAlerta
      : estilos.estadoNeutro;

  return (
    <div className={estilos.diseno}>
      <div className={estilos.columnaPrincipal}>
        <FormularioProducto
          categorias={categorias}
          producto={producto}
          ocupado={ocupado}
          guardar={(datos) => cambiar("PUT", "", datos)}
        />
      </div>

      <div className={estilos.columnaLateral}>
        <section className={estilos.tarjetaEstado} aria-labelledby="titulo-publicacion">
          <div className={estilos.cabeceraEstado}>
            <h2 id="titulo-publicacion">Publicación en tienda</h2>
            {producto.visibleEnTienda && (
              <Link
                href={`/productos/${producto.id}`}
                target="_blank"
                rel="noopener noreferrer"
                className={estilos.verEnTienda}
              >
                Ver en tienda
              </Link>
            )}
          </div>

          <p className={estadoClase}>
            {producto.visibleEnTienda && <span className={estilos.puntoVerde} aria-hidden="true" />}
            En la tienda: {describirPublicacion(producto)}
          </p>

          <ul className={estilos.requisitos}>
            <li>
              <span
                className={producto.inventarioBajo ? estilos.puntoPendiente : estilos.puntoCumplido}
                aria-hidden="true"
              />
              <span>
                {producto.inventarioBajo
                  ? "Stock bajo: agrega unidades para publicarlo"
                  : `Stock suficiente (${producto.inventario} unidades)`}
              </span>
            </li>
            <li>
              <span
                className={
                  producto.imagenes.length > 0 ? estilos.puntoCumplido : estilos.puntoPendiente
                }
                aria-hidden="true"
              />
              <span>
                {producto.imagenes.length > 0
                  ? `${producto.imagenes.length} ${producto.imagenes.length === 1 ? "imagen cargada" : "imágenes cargadas"}`
                  : "Sin imagen principal"}
              </span>
            </li>
          </ul>
        </section>

        <ImagenesDeProducto producto={producto} ocupado={ocupado} cambiar={cambiar} />
      </div>
    </div>
  );
}
