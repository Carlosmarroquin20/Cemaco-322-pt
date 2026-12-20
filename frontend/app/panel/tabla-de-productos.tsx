import Link from "next/link";
import { type Categoria, nombresPorId } from "../categorias";
import { formatearPrecio } from "../precio";
import { BotonEliminar } from "./boton-eliminar";
import { IconoLapiz, IconoSinImagen } from "./iconos-panel";
import { ImagenDeProducto } from "./imagen-de-producto";
import { describirPublicacion, type Producto } from "./producto";
import estilos from "./tabla-de-productos.module.css";

type Props = { productos: Producto[]; categorias: Categoria[]; puedeEliminar: boolean };

export function TablaDeProductos({ productos, categorias, puedeEliminar }: Props) {
  const nombres = nombresPorId(categorias);

  return (
    <div className={estilos.marco}>
      <table className={estilos.tabla}>
        <thead>
          <tr>
            <th scope="col">Imagen</th>
            <th scope="col">Producto</th>
            <th scope="col">Precio</th>
            <th scope="col">Inventario</th>
            <th scope="col">Estado en tienda</th>
            <th scope="col">Acciones</th>
          </tr>
        </thead>
        <tbody>
          {productos.map((producto) => {
            const estadoClase = producto.visibleEnTienda
              ? estilos.estadoPublicado
              : producto.inventarioBajo
                ? estilos.estadoAlerta
                : estilos.estadoNeutro;

            return (
              <tr key={producto.id}>
                <td>
                  {producto.imagenes[0] ? (
                    <span className={estilos.marcoImagen}>
                      <ImagenDeProducto
                        producto={producto.id}
                        imagen={producto.imagenes[0]}
                        alt=""
                        lado={52}
                      />
                    </span>
                  ) : (
                    <span className={estilos.sinImagen}>
                      <IconoSinImagen className={estilos.iconoSinImagen} />
                      <span>Sin imagen</span>
                    </span>
                  )}
                </td>
                <td>
                  {/* Sin esto, el navegador pediría por adelantado la página de cada producto de la lista. */}
                  <Link
                    href={`/panel/productos/${producto.id}`}
                    prefetch={false}
                    className={estilos.nombreProducto}
                  >
                    {producto.nombre}
                  </Link>
                  <span className={estilos.sku}>
                    {producto.sku} · {nombres[producto.categoriaId]}
                  </span>
                </td>
                <td className={estilos.precio}>{formatearPrecio(producto.precio)}</td>
                <td data-titulo="Inventario">
                  <span className={estilos.inventario}>
                    <span className={estilos.cantidad}>{producto.inventario}</span>
                    {producto.inventarioBajo && (
                      <span className={estilos.stockBajo}>Stock bajo</span>
                    )}
                  </span>
                </td>
                <td>
                  <span className={estadoClase}>
                    {producto.visibleEnTienda && (
                      <span className={estilos.puntoEstado} aria-hidden="true" />
                    )}
                    {describirPublicacion(producto)}
                  </span>
                </td>
                <td>
                  <div className={estilos.acciones}>
                    <Link
                      href={`/panel/productos/${producto.id}`}
                      prefetch={false}
                      aria-label={`Editar ${producto.nombre}`}
                      className={estilos.editar}
                    >
                      <IconoLapiz className={estilos.iconoLapiz} />
                      <span>Editar</span>
                    </Link>
                    {puedeEliminar && (
                      <BotonEliminar
                        ruta={`/api/panel/productos/${producto.id}`}
                        nombre={producto.nombre}
                        consecuencia="Dejará de aparecer en la tienda y en el panel."
                      />
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
