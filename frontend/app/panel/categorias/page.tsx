import type { Metadata } from "next";
import type { Categoria } from "../../categorias";
import { BotonEliminar } from "../boton-eliminar";
import { consultar } from "../consultar";
import { Encabezado } from "../encabezado";
import comunes from "../panel.module.css";
import { exigirSesion } from "../sesion";
import estilos from "./categorias.module.css";
import { FormularioCategoria } from "./formulario-categoria";

export const metadata: Metadata = { title: "Categorías | Cemaco 322 PT" };

export default async function Page() {
  const [sesion, categorias] = await Promise.all([
    exigirSesion(),
    consultar<Categoria[]>("/categorias"),
  ]);

  return (
    <div className={comunes.fondoPanel}>
      <Encabezado sesion={sesion} />
      <main className={comunes.contenido}>
        <h1 className={comunes.encabezadoPagina}>Categorías</h1>
        <p className={comunes.subtitulo}>
          La tienda las muestra como filtro. Una categoría con productos no se puede eliminar.
        </p>

        <div className={estilos.tarjeta}>
          <FormularioCategoria />
          <ul className={estilos.lista}>
            {categorias.map((categoria) => (
              <li key={categoria.id} className={estilos.fila}>
                <FormularioCategoria categoria={categoria} />
                {sesion.rol === "Administrador" && (
                  <BotonEliminar
                    ruta={`/api/panel/categorias/${categoria.id}`}
                    nombre={categoria.nombre}
                    consecuencia="Dejará de aparecer en la tienda y en el panel."
                  />
                )}
              </li>
            ))}
          </ul>
        </div>
      </main>
    </div>
  );
}
