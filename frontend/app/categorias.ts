// Las claves son las de la API (Categoria.cs). Aquí solo se decide cómo se leen.
export const CATEGORIAS = {
  OllasYSartenes: "Ollas y sartenes",
  Electrodomesticos: "Electrodomésticos",
  MesaYVajilla: "Mesa y vajilla",
  Utensilios: "Utensilios",
} as const;

export type Categoria = keyof typeof CATEGORIAS;

export const esCategoria = (texto: string): texto is Categoria => Object.hasOwn(CATEGORIAS, texto);
