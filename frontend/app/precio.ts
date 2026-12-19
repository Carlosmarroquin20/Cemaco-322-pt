const quetzales = new Intl.NumberFormat("es-GT", { style: "currency", currency: "GTQ" });

export const formatearPrecio = (precio: number) => quetzales.format(precio);
