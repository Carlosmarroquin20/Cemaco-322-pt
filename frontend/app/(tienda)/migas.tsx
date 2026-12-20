import Link from "next/link";
import estilos from "./migas.module.css";

type Props = { pasos: { texto: string; destino: string }[]; actual: string };

export function Migas({ pasos, actual }: Props) {
  return (
    <nav aria-label="Ruta de navegación" className={estilos.migas}>
      {pasos.map(({ texto, destino }) => (
        <span key={destino} className={estilos.paso}>
          <Link href={destino}>{texto}</Link>
          <span aria-hidden="true">/</span>
        </span>
      ))}
      <span aria-current="page">{actual}</span>
    </nav>
  );
}
