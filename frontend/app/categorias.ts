export type Categoria = { id: string; nombre: string };

/** El nombre de cada categoría a partir de su id, que es lo que guarda un producto. */
export const nombresPorId = (categorias: Categoria[]): Record<string, string> =>
  Object.fromEntries(categorias.map(({ id, nombre }) => [id, nombre]));
