import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export type TarjetaDelCliente = { ultimosCuatro: string; vence: string; saldo: number };

async function consultar(ruta: string) {
  const respuesta = await fetch(`${process.env.API_URL}/api/cuenta${ruta}`, {
    headers: { cookie: (await cookies()).toString() },
    cache: "no-store",
  });

  if (respuesta.status === 401) redirect("/cuenta/entrar");
  if (!respuesta.ok) throw new Error(`La API respondió ${respuesta.status} en la cuenta.`);
  return respuesta.json();
}

export const leerCorreo = async (): Promise<string | null> =>
  ((await consultar("/sesion")) as { correo: string | null }).correo;

export const leerTarjeta = (): Promise<TarjetaDelCliente> => consultar("/tarjeta");

/** Para entrar o crear una cuenta: quien ya tiene sesión no necesita esas páginas. */
export async function exigirSinSesion() {
  if (await leerCorreo()) redirect("/cuenta");
}
