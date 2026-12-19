import Link from "next/link";
import estilos from "./encabezado.module.css";
import { EnlacesDeCemaco } from "./enlaces-de-cemaco";

const pendiente = "Disponible próximamente";

export function Encabezado() {
  return (
    <header className={estilos.encabezado}>
      <div className={estilos.cintillo}>
        <EnlacesDeCemaco
          enlaces={{
            Juguetón: "/jugueton",
            "¿Eres empresa? Conoce los beneficios": "https://empresas.cemaco.com/",
          }}
        />
      </div>
      <div className={estilos.principal}>
        <Link href="/" className={estilos.logo}>
          CEMACO
        </Link>
        <input
          type="search"
          aria-label="Buscar productos"
          placeholder="¿Qué estás buscando? (próximamente)"
          disabled
        />
        <button type="button" title={pendiente} disabled>
          Iniciar sesión
        </button>
        <button type="button" title={pendiente} disabled>
          Carrito
        </button>
      </div>
      <nav aria-label="Secciones de cemaco.com" className={estilos.navegacion}>
        <EnlacesDeCemaco
          enlaces={{
            Departamentos: "/",
            "Lo más nuevo": "/novedades",
            "Guía de regalos": "/guiasderegalo",
            "Bodas y registros": "/registro-de-regalos",
            "Puntos Privilegio": "/privilegio",
            Tiendas: "/tiendas",
            Revistas: "/revistas",
          }}
        />
      </nav>
    </header>
  );
}
