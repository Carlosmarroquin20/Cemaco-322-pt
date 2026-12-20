import Link from "next/link";
import estilos from "./paginacion.module.css";

export type Pagina<T> = { elementos: T[]; numero: number; total: number; paginas: number };

type Props = {
  numero: number;
  paginas: number;
  /** Lo demás que lleva la dirección, como el filtro, para no perderlo al cambiar de página. */
  consulta?: Record<string, string>;
};

export function Paginacion({ numero, paginas, consulta }: Props) {
  if (paginas <= 1) return null;

  const irA = (pagina: number) =>
    `?${new URLSearchParams({ ...consulta, pagina: String(pagina) })}`;

  return (
    <nav aria-label="Páginas" className={estilos.paginacion}>
      {numero > 1 && (
        <Link href={irA(numero - 1)} className={estilos.boton}>
          <svg
            viewBox="0 0 16 16"
            width="14"
            height="14"
            fill="none"
            aria-hidden="true"
            className={estilos.icono}
          >
            <path
              d="M10 3.5 5.5 8 10 12.5"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          Anterior
        </Link>
      )}
      <span className={estilos.estado}>
        Página {numero} de {paginas}
      </span>
      {numero < paginas && (
        <Link href={irA(numero + 1)} className={estilos.boton}>
          Siguiente
          <svg
            viewBox="0 0 16 16"
            width="14"
            height="14"
            fill="none"
            aria-hidden="true"
            className={estilos.icono}
          >
            <path
              d="M6 3.5 10.5 8 6 12.5"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </Link>
      )}
    </nav>
  );
}
