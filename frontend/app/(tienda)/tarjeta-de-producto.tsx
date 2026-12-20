import Link from "next/link";
import { formatearPrecio } from "../precio";
import type { ProductoDeTienda } from "./consultar-productos";
import estilos from "./tarjeta-de-producto.module.css";

export function TarjetaDeProducto({ producto }: { producto: ProductoDeTienda }) {
  return (
    <li>
      {/* Sin prefetch={false}, el navegador pediría por adelantado la página de cada producto de la lista. */}
      <Link href={`/productos/${producto.id}`} prefetch={false} className={estilos.tarjeta}>
        {/* El texto alternativo va vacío porque el nombre está justo debajo: se leería dos veces. */}
        {/* biome-ignore lint/performance/noImgElement: la API ya entrega una miniatura, y el optimizador de Next.js guardaría la foto de un producto que luego se oculta. */}
        <img
          src={`/api/productos/${producto.id}/imagenes/${producto.imagen}?miniatura=true`}
          alt=""
          width={229}
          height={200}
          loading="lazy"
        />
        <h2>{producto.nombre}</h2>
        <p>{formatearPrecio(producto.precio)}</p>
      </Link>
    </li>
  );
}
