import Link from "next/link";
import estilos from "./encabezado.module.css";
import { SITIO_CEMACO } from "./enlaces-de-cemaco";
import { IconoCarrito, IconoLupa, IconoUsuario } from "./iconos";

const pendiente = "Disponible próximamente";

const ENLACES_DE_CEMACO = [
  { texto: "Departamentos", destino: "/", clase: estilos.enlaceMenu },
  { texto: "Lo más nuevo", destino: "/novedades", clase: estilos.pildoraNovedades },
  { texto: "Guía de regalos", destino: "/guiasderegalo", clase: estilos.pildoraRegalos },
  { texto: "Bodas y registros", destino: "/registro-de-regalos", clase: estilos.enlaceMenu },
  { texto: "Puntos Privilegio", destino: "/privilegio", clase: estilos.enlaceMenu },
  { texto: "Tiendas", destino: "/tiendas", clase: estilos.enlaceMenu },
  { texto: "Revistas", destino: "/revistas", clase: estilos.enlaceMenu },
];

export function Encabezado() {
  return (
    <header className={estilos.encabezado}>
      <div className={estilos.cintillo}>
        <ul className={estilos.listaCintillo}>
          <li>
            <a href={new URL("/jugueton", SITIO_CEMACO).href} className={estilos.enlaceJugueton}>
              Juguetón
            </a>
          </li>
          <li>
            <a href="https://empresas.cemaco.com/" className={estilos.enlaceEmpresas}>
              <strong>¿Eres empresa?</strong> Conoce los beneficios
            </a>
          </li>
        </ul>
      </div>

      <div className={estilos.principal}>
        <Link href="/" className={estilos.logo}>
          CEMACO
        </Link>

        <div className={estilos.buscador}>
          <input
            type="search"
            aria-label="Buscar productos"
            placeholder="¿Qué estás buscando? (próximamente)"
            disabled
            className={estilos.entradaBusqueda}
          />
          <IconoLupa className={estilos.iconoLupa} />
        </div>

        <div className={estilos.acciones}>
          <button type="button" title={pendiente} disabled className={estilos.accion}>
            <IconoUsuario className={estilos.iconoAccion} />
            <span>Iniciar sesión</span>
          </button>
          <button type="button" title={pendiente} disabled className={estilos.accion}>
            <IconoCarrito className={estilos.iconoAccion} />
            <span>Carrito</span>
          </button>
        </div>
      </div>

      <nav aria-label="Secciones" className={estilos.navegacion}>
        <ul className={estilos.listaMenu}>
          <li className={estilos.itemConSeparador}>
            <Link href="/productos" className={estilos.enlaceProductos}>
              Productos
            </Link>
          </li>
          {ENLACES_DE_CEMACO.map(({ texto, destino, clase }) => (
            <li key={texto}>
              <a href={new URL(destino, SITIO_CEMACO).href} className={clase}>
                {texto}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
