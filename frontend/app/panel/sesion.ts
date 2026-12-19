import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export type Sesion = { correo: string; rol: "Administrador" | "Colaborador" };

/** Cada página del panel la llama: un layout no se vuelve a ejecutar al navegar entre páginas. */
export async function exigirSesion(): Promise<Sesion> {
  const respuesta = await fetch(`${process.env.API_URL}/api/panel/sesion`, {
    headers: { cookie: (await cookies()).toString() },
  });

  if (respuesta.status === 401) redirect("/panel/login");
  if (!respuesta.ok)
    throw new Error(`La API respondió ${respuesta.status} al consultar la sesión.`);

  return respuesta.json();
}
