import { notFound } from "next/navigation";
import { cache } from "react";

type Servicio = {
  id: string;
  titulo: string;
  resumen: string;
  secciones: { titulo: string; texto: string }[];
};

/** Con cache, el título de la pestaña y la página comparten una sola consulta. */
export const leerServicio = cache(async (id: string): Promise<Servicio> => {
  const respuesta = await fetch(`${process.env.API_URL}/api/servicios/${encodeURIComponent(id)}`, {
    cache: "no-store",
  });

  if (respuesta.status === 404) notFound();
  if (!respuesta.ok) throw new Error(`La API respondió ${respuesta.status} al leer un servicio.`);
  return respuesta.json();
});
