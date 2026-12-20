import Link from "next/link";
import type { Categoria } from "../categorias";
import estilos from "./filtro-de-categorias.module.css";

type Props = { categorias: Categoria[]; elegida?: Categoria };

export function FiltroDeCategorias({ categorias, elegida }: Props) {
  return (
    <nav aria-label="Categorías" className={estilos.filtro}>
      <Link href="/productos" aria-current={elegida ? undefined : "page"}>
        Todas
      </Link>
      {categorias.map(({ id, nombre }) => (
        <Link
          key={id}
          href={`/productos?categoria=${id}`}
          aria-current={id === elegida?.id ? "page" : undefined}
        >
          {nombre}
        </Link>
      ))}
    </nav>
  );
}
