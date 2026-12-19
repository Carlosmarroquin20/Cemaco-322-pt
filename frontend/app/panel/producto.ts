export type Producto = {
  id: string;
  nombre: string;
  descripcion: string;
  precio: number;
  sku: string;
  inventario: number;
  inventarioBajo: boolean;
  imagenes: string[];
  visibleEnTienda: boolean;
  version: number;
};

export type Pagina<T> = { elementos: T[]; numero: number; total: number; paginas: number };
