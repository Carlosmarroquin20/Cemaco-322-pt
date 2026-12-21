export type OpcionesDeEntrega = {
  costoADomicilio: number;
  tiendas: { nombre: string; direccion: string }[];
};

export async function leerOpcionesDeEntrega(): Promise<OpcionesDeEntrega> {
  const respuesta = await fetch(`${process.env.API_URL}/api/entregas`, { cache: "no-store" });
  if (!respuesta.ok) throw new Error(`La API respondió ${respuesta.status} en las entregas.`);
  return respuesta.json();
}
