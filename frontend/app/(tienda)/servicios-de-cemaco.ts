import {
  IconoAutoservicio,
  IconoAyuda,
  IconoEscudo,
  IconoTarjetaPago,
} from "./ilustraciones-inicio";

export const SERVICIOS_CEMACO = [
  {
    titulo: "Retirar en tienda",
    descripcion: "Consulta el servicio de autoservicio en cemaco.com.",
    destino: "/autoservicio",
    icono: IconoAutoservicio,
  },
  {
    titulo: "Métodos de pago",
    descripcion: "Revisa los medios aceptados en cemaco.com.",
    destino: "/metodos-de-pago",
    icono: IconoTarjetaPago,
  },
  {
    titulo: "Garantía total",
    descripcion: "Conoce las condiciones de respaldo en cemaco.com.",
    destino: "/garantia-total",
    icono: IconoEscudo,
  },
  {
    titulo: "Preguntas frecuentes",
    descripcion: "Resuelve tus dudas de compra en cemaco.com.",
    destino: "/preguntas-frecuentes",
    icono: IconoAyuda,
  },
];
