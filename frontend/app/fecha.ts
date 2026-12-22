// Con la zona horaria escrita: el servidor puede estar en otro país.
const fecha = new Intl.DateTimeFormat("es-GT", {
  dateStyle: "long",
  timeStyle: "short",
  timeZone: "America/Guatemala",
});

export const formatearFecha = (texto: string) => fecha.format(new Date(texto));
