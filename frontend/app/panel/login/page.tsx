import type { Metadata } from "next";
import { FormularioLogin } from "./formulario-login";
import estilos from "./login.module.css";

export const metadata: Metadata = { title: "Iniciar sesión | Cemaco 322 PT" };

export default function Page() {
  return (
    <main className={estilos.pagina}>
      <div className={estilos.tarjeta}>
        <h1>Panel de Cemaco 322</h1>
        <FormularioLogin />
      </div>
    </main>
  );
}
