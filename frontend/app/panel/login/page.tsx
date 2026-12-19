import type { Metadata } from "next";
import { FormularioLogin } from "./formulario-login";

export const metadata: Metadata = { title: "Iniciar sesión | Cemaco 322 PT" };

export default function Page() {
  return (
    <main>
      <h1>Iniciar sesión</h1>
      <FormularioLogin />
    </main>
  );
}
