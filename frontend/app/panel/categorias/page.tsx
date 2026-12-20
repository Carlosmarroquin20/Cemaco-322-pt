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
      <Encabezado sesion={sesion} actual="categorias" />
      <main className={comunes.contenido}>
        <div className={comunes.titulo}>
          <div>
            <h1 className={comunes.encabezadoPagina}>
              Categorías <span className={comunes.contador}>{categorias.length}</span>
            </h1>
            <p className={comunes.subtitulo}>
              La tienda las muestra como filtro. Una categoría con productos no se puede eliminar.
            </p>
          </div>
        </div>

        <div className={estilos.diseno}>
          <aside className={estilos.columnaLateral} aria-label="Crear categoría y reglas">
            <section className={estilos.tarjeta} aria-labelledby="titulo-nueva-categoria">
              <h2 id="titulo-nueva-categoria" className={estilos.tituloTarjeta}>
                Agregar categoría
              </h2>
              <p className={estilos.descripcionTarjeta}>
                Aparecerá como filtro en la tienda y disponible al asignar productos.
              </p>
              <FormularioCategoria />
            </section>

            <section className={estilos.tarjeta} aria-labelledby="titulo-reglas-categorias">
              <h2 id="titulo-reglas-categorias" className={estilos.tituloTarjeta}>
                Toma en cuenta
              </h2>
              <ul className={estilos.notas}>
                <li>
                  <span className={estilos.puntoNota} aria-hidden="true" />
                  Los nombres se muestran directamente en el filtro de la tienda.
                </li>
                <li>
                  <span className={estilos.puntoNota} aria-hidden="true" />
                  Una categoría con productos asignados no se puede eliminar.
                </li>
                {sesion.rol !== "Administrador" && (
                  <li>
                    <span className={estilos.puntoNota} aria-hidden="true" />
                    Solo un Administrador puede eliminar categorías.
                  </li>
                )}
              </ul>
            </section>
          </aside>

          <section className={estilos.tarjetaLista} aria-labelledby="titulo-lista-categorias">
            <div className={estilos.cabeceraLista}>
              <h2 id="titulo-lista-categorias">Categorías registradas</h2>
              <span className={estilos.etiquetaAcciones}>Acciones</span>
            </div>

            {categorias.length === 0 ? (
              <div className={estilos.vacio}>
                <p>Todavía no hay categorías registradas.</p>
                <span>Escribe un nombre y pulsa «Agregar» para crear la primera.</span>
              </div>
            ) : (
              <ul className={estilos.lista}>
                {categorias.map((categoria) => (
                  <li key={categoria.id} className={estilos.fila}>
                    <FormularioCategoria categoria={categoria} />
                    {sesion.rol === "Administrador" && (
                      <div className={estilos.zonaEliminar}>
                        <BotonEliminar
                          ruta={`/api/panel/categorias/${categoria.id}`}
                          nombre={categoria.nombre}
                          consecuencia="Dejará de aparecer en la tienda y en el panel."
                        />
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
