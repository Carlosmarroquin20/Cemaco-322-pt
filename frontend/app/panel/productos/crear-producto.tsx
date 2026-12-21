"use client";

import { useRouter } from "next/navigation";
import type { Categoria } from "../../categorias";
import { enviar, leerProblema } from "../../enviar";
import type { Producto } from "../producto";
import { FormularioProducto } from "./formulario-producto";

export function CrearProducto({ categorias }: { categorias: Categoria[] }) {
  const router = useRouter();

  async function crear(datos: unknown) {
    const respuesta = await enviar("POST", "/api/panel/productos", datos).catch(() => null);
    if (!respuesta?.ok) return leerProblema(respuesta, "No se pudo guardar. Intenta de nuevo.");

    const { id }: Producto = await respuesta.json();
    // Reemplaza la dirección para que el botón Atrás no vuelva al formulario vacío.
    router.replace(`/panel/productos/${id}`);
    // La lista que el navegador guarda en memoria ya no está al día.
    router.refresh();
  }

  return <FormularioProducto categorias={categorias} guardar={crear} />;
}
