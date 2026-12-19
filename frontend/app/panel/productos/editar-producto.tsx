"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { enviar, leerProblema, type Metodo } from "../enviar";
import { describirPublicacion, type Producto } from "../producto";
import { FormularioProducto } from "./formulario-producto";
import { ImagenesDeProducto } from "./imagenes-de-producto";

export function EditarProducto({ inicial }: { inicial: Producto }) {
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

  return (
    <>
      <p>En la tienda: {describirPublicacion(producto)}</p>
      <FormularioProducto
        producto={producto}
        ocupado={ocupado}
        guardar={(datos) => cambiar("PUT", "", datos)}
      />
      <ImagenesDeProducto producto={producto} ocupado={ocupado} cambiar={cambiar} />
    </>
  );
}
