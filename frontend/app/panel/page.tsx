import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { Categoria } from "../categorias";
import { type Pagina, Paginacion } from "../paginacion";
import { Buscador } from "./buscador";
import { consultar } from "./consultar";
import { Encabezado } from "./encabezado";
import { IconoMas } from "./iconos-panel";
import estilos from "./panel.module.css";
import type { Producto, ResumenDeProductos } from "./producto";
import { exigirSesion } from "./sesion";
import { TablaDeProductos } from "./tabla-de-productos";

export const metadata: Metadata = { title: "Productos | Cemaco 322 PT" };

const FILTROS = [
  { valor: "", etiqueta: "Todos" },
  { valor: "publicados", etiqueta: "Publicados" },
  { valor: "stockBajo", etiqueta: "Stock bajo" },
  { valor: "sinImagen", etiqueta: "Sin imagen" },
];

export default async function Page({ searchParams }: PageProps<"/panel">) {
  const { pagina = "1", buscar = "", filtro = "" } = await searchParams;
  const texto = String(buscar).trim();
  const filtroActivo = String(filtro).trim();
  const consultaActiva: Record<string, string> = {};
  if (texto) consultaActiva.buscar = texto;
  if (filtroActivo) consultaActiva.filtro = filtroActivo;

  const armarConsulta = (numero: string) =>
    new URLSearchParams({ ...consultaActiva, pagina: numero });

  const [sesion, productos, resumen, categorias] = await Promise.all([
    exigirSesion(),
    consultar<Pagina<Producto>>(`/productos?${armarConsulta(String(pagina))}`),
    consultar<ResumenDeProductos>("/productos/resumen"),
    consultar<Categoria[]>("/categorias"),
  ]);

  // Pasa al eliminar el único producto de la última página.
  if (productos.numero > 1 && productos.numero > productos.paginas)
    redirect(`/panel?${armarConsulta(String(Math.max(1, productos.paginas)))}`);

  const porPagina = 20;
  const desde = (productos.numero - 1) * porPagina + 1;
  const hasta = desde + productos.elementos.length - 1;

  function enlaceFiltro(valor: string) {
    const parametros = new URLSearchParams();
    if (texto) parametros.set("buscar", texto);
    if (valor) parametros.set("filtro", valor);
    const cadena = parametros.toString();
    return cadena ? `/panel?${cadena}` : "/panel";
  }

  return (
    <div className={estilos.fondoPanel}>
      <Encabezado sesion={sesion} />
      <main className={estilos.contenido}>
        <div className={estilos.titulo}>
          <div>
            <h1 className={estilos.encabezadoPagina}>
              Productos <span className={estilos.contador}>{resumen.total}</span>
            </h1>
            <p className={estilos.subtitulo}>
              Administra el catálogo, precios e inventario de tu tienda
            </p>
          </div>
          <Link href="/panel/productos/nuevo" className={estilos.botonNuevo}>
            <IconoMas className={estilos.iconoMas} />
            <span>Nuevo producto</span>
          </Link>
        </div>

        <section aria-label="Resumen del catálogo" className={estilos.resumen}>
          <div className={estilos.tarjetaKpi}>
            <span className={estilos.etiquetaKpi}>Total productos</span>
            <strong className={estilos.valorKpi}>{resumen.total}</strong>
          </div>
          <div className={estilos.tarjetaKpi}>
            <span className={estilos.etiquetaKpi}>
              <span className={estilos.puntoPublicado} aria-hidden="true" />
              Publicados
            </span>
            <strong className={estilos.valorKpi}>{resumen.publicados}</strong>
          </div>
          <div className={estilos.tarjetaKpi}>
            <span className={estilos.etiquetaKpi}>
              <span className={estilos.puntoStockBajo} aria-hidden="true" />
              Stock bajo
            </span>
            <strong className={estilos.valorKpi}>{resumen.stockBajo}</strong>
          </div>
          <div className={estilos.tarjetaKpi}>
            <span className={estilos.etiquetaKpi}>
              <span className={estilos.puntoSinImagen} aria-hidden="true" />
              Sin imagen
            </span>
            <strong className={estilos.valorKpi}>{resumen.sinImagen}</strong>
          </div>
        </section>

        <section className={estilos.tarjetaPrincipal} aria-label="Listado de productos">
          <div className={estilos.barraHerramientas}>
            {/* Con key, el campo se vacía al volver a ver todos. */}
            <Buscador key={`${texto}-${filtroActivo}`} texto={texto} filtro={filtroActivo} />

            <nav aria-label="Filtrar productos" className={estilos.filtros}>
              {FILTROS.map(({ valor, etiqueta }) => {
                const activo = filtroActivo === valor;
                return (
                  <Link
                    key={etiqueta}
                    href={enlaceFiltro(valor)}
                    aria-current={activo ? "page" : undefined}
                    className={activo ? estilos.filtroActivo : estilos.filtro}
                  >
                    {etiqueta}
                  </Link>
                );
              })}
            </nav>
          </div>

          {productos.total === 0 ? (
            <div className={estilos.vacio}>
              <p>
                {texto
                  ? `Ningún producto coincide con «${texto}».`
                  : filtroActivo
                    ? "No hay productos que coincidan con este filtro."
                    : "Todavía no hay productos."}
              </p>
              {(texto || filtroActivo) && (
                <Link href="/panel" className={estilos.enlaceReiniciar}>
                  Ver todos los productos
                </Link>
              )}
            </div>
          ) : (
            <TablaDeProductos
              productos={productos.elementos}
              categorias={categorias}
              puedeEliminar={sesion.rol === "Administrador"}
            />
          )}

          {productos.total > 0 && (
            <div className={estilos.pieTabla}>
              <p className={estilos.conteoMostrado}>
                Mostrando {desde}–{hasta} de {productos.total}{" "}
                {productos.total === 1 ? "producto" : "productos"}
              </p>
              <div className={estilos.zonaPaginacion}>
                <Paginacion
                  numero={productos.numero}
                  paginas={productos.paginas}
                  consulta={consultaActiva}
                />
              </div>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
