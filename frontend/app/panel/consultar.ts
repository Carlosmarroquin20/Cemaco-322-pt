import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";

/** Lee de la API, desde el servidor, con la sesión de quien abrió la página. */
export async function consultar<T>(ruta: string): Promise<T> {
  const respuesta = await fetch(`${process.env.API_URL}/api/panel${ruta}`, {
    headers: { cookie: (await cookies()).toString() },
  });

  if (respuesta.status === 401) redirect("/panel/login");
  // 400 es una dirección mal escrita, por ejemplo ?pagina=abc: para quien la abre, tampoco existe.
  if (respuesta.status === 404 || respuesta.status === 400) notFound();
  if (!respuesta.ok) throw new Error(`La API respondió ${respuesta.status} en ${ruta}.`);

  return respuesta.json();
}
