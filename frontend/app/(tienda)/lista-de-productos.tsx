import type { ProductoDeTienda } from "./consultar-productos";
import estilos from "./lista-de-productos.module.css";
import { TarjetaDeProducto } from "./tarjeta-de-producto";

export function ListaDeProductos({ productos }: { productos: ProductoDeTienda[] }) {
  return (
    <ul className={estilos.lista}>
      {productos.map((producto) => (
        <TarjetaDeProducto key={producto.id} producto={producto} />
      ))}
    </ul>
  );
}
