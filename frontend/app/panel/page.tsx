import type { Metadata } from "next";
import { BotonSalir } from "./boton-salir";
import { exigirSesion } from "./sesion";

export const metadata: Metadata = { title: "Panel | Cemaco 322 PT" };

export default async function Page() {
  const sesion = await exigirSesion();

  return (
    <main>
      <h1>Panel</h1>
      <p>
        {sesion.correo} ({sesion.rol})
      </p>
      <BotonSalir />
    </main>
  );
}
