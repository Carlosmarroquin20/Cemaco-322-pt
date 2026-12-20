import Link from "next/link";
import { CATEGORIAS, type Categoria } from "../categorias";
import estilos from "./filtro-de-categorias.module.css";

export function FiltroDeCategorias({ elegida }: { elegida?: Categoria }) {
  return (
    <nav aria-label="Categorías" className={estilos.filtro}>
      <Link href="/productos" aria-current={elegida ? undefined : "page"}>
        Todas
      </Link>
      {Object.entries(CATEGORIAS).map(([categoria, nombre]) => (
        <Link
          key={categoria}
          href={`/productos?categoria=${categoria}`}
          aria-current={categoria === elegida ? "page" : undefined}
        >
          {nombre}
        </Link>
      ))}
    </nav>
  );
}
