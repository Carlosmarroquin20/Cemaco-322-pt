import Link from "next/link";
import type { Categoria } from "../categorias";
import estilos from "./filtro-de-categorias.module.css";

type Props = {
  categorias: Categoria[];
  elegida?: Categoria;
  /** Lo que se busca, para no perderlo al cambiar de categoría. */
  buscar?: string;
};

export function FiltroDeCategorias({ categorias, elegida, buscar }: Props) {
  const filtrar = (categoria?: string) => {
    const consulta = new URLSearchParams({
      ...(buscar && { buscar }),
      ...(categoria && { categoria }),
    });
    return consulta.size > 0 ? `/productos?${consulta}` : "/productos";
  };

  return (
    <nav aria-label="Categorías" className={estilos.filtro}>
      <Link href={filtrar()} aria-current={elegida ? undefined : "page"}>
        Todas
      </Link>
      {categorias.map(({ id, nombre }) => (
        <Link key={id} href={filtrar(id)} aria-current={id === elegida?.id ? "page" : undefined}>
          {nombre}
        </Link>
      ))}
    </nav>
  );
}
