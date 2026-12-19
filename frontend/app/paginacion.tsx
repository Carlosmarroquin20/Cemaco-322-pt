import Link from "next/link";
import estilos from "./paginacion.module.css";

export type Pagina<T> = { elementos: T[]; numero: number; total: number; paginas: number };

export function Paginacion({ numero, paginas }: { numero: number; paginas: number }) {
  if (paginas <= 1) return null;

  return (
    <nav aria-label="Páginas" className={estilos.paginacion}>
      {numero > 1 && <Link href={`?pagina=${numero - 1}`}>Anterior</Link>}
      <span>
        Página {numero} de {paginas}
      </span>
      {numero < paginas && <Link href={`?pagina=${numero + 1}`}>Siguiente</Link>}
    </nav>
  );
}
