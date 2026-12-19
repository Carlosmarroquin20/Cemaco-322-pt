"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { enviar, leerProblema } from "../enviar";
import type { Producto } from "../producto";
import { FormularioProducto } from "./formulario-producto";

export function EditarProducto({ inicial }: { inicial: Producto }) {
  const router = useRouter();
  const [producto, setProducto] = useState(inicial);

  async function guardar(datos: unknown) {
    const respuesta = await enviar(
      "PUT",
      `/api/panel/productos/${producto.id}?version=${producto.version}`,
      datos,
    ).catch(() => null);
    if (!respuesta?.ok) return leerProblema(respuesta, "No se pudo guardar. Intenta de nuevo.");

    // Guarda la versión nueva: la necesita el siguiente cambio.
    setProducto(await respuesta.json());
    // La lista que el navegador guarda en memoria ya no está al día.
    router.refresh();
  }

  return <FormularioProducto producto={producto} guardar={guardar} />;
}
