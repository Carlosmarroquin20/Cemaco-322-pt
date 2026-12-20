import Link from "next/link";
import { CATEGORIAS } from "../categorias";
import { formatearPrecio } from "../precio";
import { BotonEliminar } from "./boton-eliminar";
import { ImagenDeProducto } from "./imagen-de-producto";
import { describirPublicacion, type Producto } from "./producto";
import estilos from "./tabla-de-productos.module.css";

type Props = { productos: Producto[]; puedeEliminar: boolean };

export function TablaDeProductos({ productos, puedeEliminar }: Props) {
  return (
    <div className={estilos.marco}>
      <table className={estilos.tabla}>
        <thead>
          <tr>
            <th scope="col">Imagen</th>
            <th scope="col">Producto</th>
            <th scope="col">Precio</th>
            <th scope="col">Inventario</th>
            <th scope="col">Tienda</th>
            <th scope="col">Acciones</th>
          </tr>
        </thead>
        <tbody>
          {productos.map((producto) => (
            <tr key={producto.id}>
              <td>
                {producto.imagenes[0] ? (
                  <ImagenDeProducto
                    producto={producto.id}
                    imagen={producto.imagenes[0]}
                    alt=""
                    lado={64}
                  />
                ) : (
                  <span className={estilos.sinImagen}>Sin imagen</span>
                )}
              </td>
              <td>
                {/* Sin esto, el navegador pediría por adelantado la página de cada producto de la lista. */}
                <Link href={`/panel/productos/${producto.id}`} prefetch={false}>
                  {producto.nombre}
                </Link>
                <span className={estilos.sku}>
                  {producto.sku} · {CATEGORIAS[producto.categoria]}
                </span>
              </td>
              <td>{formatearPrecio(producto.precio)}</td>
              <td data-titulo="Inventario">
                {producto.inventario}{" "}
                {producto.inventarioBajo && <span className={estilos.stockBajo}>Stock bajo</span>}
              </td>
              <td>{describirPublicacion(producto)}</td>
              <td>
                <div className={estilos.acciones}>
                  <Link
                    href={`/panel/productos/${producto.id}`}
                    prefetch={false}
                    aria-label={`Editar ${producto.nombre}`}
                    className={estilos.editar}
                  >
                    Editar
                  </Link>
                  {puedeEliminar && <BotonEliminar id={producto.id} nombre={producto.nombre} />}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
