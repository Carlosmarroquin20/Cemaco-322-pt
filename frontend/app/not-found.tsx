import Link from "next/link";
import estilos from "./mensaje.module.css";

export default function NotFound() {
  return (
    <main className={estilos.mensaje}>
      <h1>No encontramos esta página</h1>
      <p>Puede que la dirección esté mal escrita o que ya no exista.</p>
      <Link href="/">Ir al inicio</Link>
    </main>
  );
}
