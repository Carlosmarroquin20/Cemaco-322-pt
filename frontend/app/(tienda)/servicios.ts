import { IconoTiendaPie } from "./iconos-pie";
import { IconoAutoservicio, IconoEscudo, IconoTarjetaPago } from "./ilustraciones-inicio";

/** Las páginas de servicio de esta tienda. Sin plazos ni costos: esos solo los da la API. */
export const SERVICIOS = [
  {
    titulo: "Envíos y retiro en tienda",
    descripcion: "Recíbelo en casa o recógelo gratis en una tienda.",
    destino: "/servicios/envios",
    icono: IconoAutoservicio,
  },
  {
    titulo: "Garantía",
    descripcion: "Qué cubre y cómo pedirla.",
    destino: "/servicios/garantia",
    icono: IconoEscudo,
  },
  {
    titulo: "Devoluciones",
    descripcion: "En qué plazo y condiciones puedes devolver un producto.",
    destino: "/servicios/devoluciones",
    icono: IconoTarjetaPago,
  },
  {
    titulo: "Tiendas",
    descripcion: "Dónde puedes recoger tu pedido.",
    destino: "/servicios/tiendas",
    icono: IconoTiendaPie,
  },
];
