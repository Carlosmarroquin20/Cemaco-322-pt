import type { Metadata } from "next";
import Link from "next/link";
import type { Categoria } from "../../../categorias";
import { consultar } from "../../consultar";
import { Encabezado } from "../../encabezado";
import { IconoFlechaIzquierda, IconoSubirImagen } from "../../iconos-panel";
import estilos from "../../panel.module.css";
import { exigirSesion } from "../../sesion";
import { CrearProducto } from "../crear-producto";
import nuevo from "./nuevo.module.css";

export const metadata: Metadata = { title: "Nuevo producto | Cemaco 322 PT" };

export default async function Page() {
  const [sesion, categorias] = await Promise.all([
    exigirSesion(),
    consultar<Categoria[]>("/categorias"),
  ]);

  return (
    <div className={estilos.fondoPanel}>
      <Encabezado sesion={sesion} />
      <main className={estilos.contenido}>
        <nav aria-label="Ruta de navegación" className={estilos.migas}>
          <Link href="/panel">Productos</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">Nuevo producto</span>
        </nav>

        <div className={estilos.titulo}>
          <div>
            <h1 className={estilos.encabezadoPagina}>Nuevo producto</h1>
            <p className={estilos.subtitulo}>
              Completa los datos básicos; al guardar podrás subir las imágenes del producto
            </p>
          </div>
          <Link href="/panel" className={estilos.botonVolver}>
            <IconoFlechaIzquierda />
            Volver a productos
          </Link>
        </div>

        <div className={nuevo.diseno}>
          <div className={nuevo.columnaPrincipal}>
            <CrearProducto categorias={categorias} />
          </div>

          <aside className={nuevo.columnaLateral} aria-label="Imágenes y publicación en tienda">
            <section className={nuevo.tarjeta} aria-labelledby="titulo-imagenes-nuevo">
              <div className={nuevo.cabeceraTarjeta}>
                <h2 id="titulo-imagenes-nuevo">Imágenes del producto</h2>
                <span className={nuevo.paso}>Paso 2</span>
              </div>
              <div className={nuevo.zonaPendiente}>
                <IconoSubirImagen className={nuevo.iconoSubir} />
                <p className={nuevo.tituloZona}>Disponible al guardar</p>
                <p className={nuevo.textoZona}>
                  Guarda primero los datos del producto. Al crearlo pasarás automáticamente a su
                  ficha para subir hasta 6 imágenes (JPEG, PNG o WebP).
                </p>
              </div>
            </section>

            <section className={nuevo.tarjeta} aria-labelledby="titulo-publicacion-nuevo">
              <div className={nuevo.cabeceraTarjeta}>
                <h2 id="titulo-publicacion-nuevo">Publicación en tienda</h2>
              </div>
              <p className={nuevo.estadoBorrador}>
                <span className={nuevo.puntoBorrador} aria-hidden="true" />
                Borrador · Sin guardar
              </p>
              <ul className={nuevo.requisitos}>
                <li>
                  <span className={nuevo.puntoNeutro} aria-hidden="true" />
                  Datos generales, categoría, precio y SKU válidos
                </li>
                <li>
                  <span className={nuevo.puntoNeutro} aria-hidden="true" />
                  Inventario suficiente para publicar
                </li>
                <li>
                  <span className={nuevo.puntoNeutro} aria-hidden="true" />
                  Al menos una imagen cargada
                </li>
              </ul>
              <p className={nuevo.notaPie}>
                El producto aparecerá automáticamente en la tienda cuando cumpla las condiciones de
                publicación.
              </p>
            </section>
          </aside>
        </div>
      </main>
    </div>
  );
}
