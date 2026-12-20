export type Errores = Record<string, string>;

// Repite los límites de la API solo para avisar mientras se escribe. La API los revisa siempre.
const reglas: Record<string, (valor: string) => string | false> = {
  nombre: (valor) =>
    (!valor.trim() && "Escribe el nombre.") ||
    (valor.length > 150 && "El nombre acepta hasta 150 caracteres."),
  descripcion: (valor) =>
    (!valor.trim() && "Escribe la descripción.") ||
    (valor.length > 2000 && "La descripción acepta hasta 2000 caracteres."),
  categoriaId: (valor) => !valor && "Elige la categoría.",
  // Si lo escrito no es un número, el navegador entrega un texto vacío.
  precio: (valor) =>
    (!valor && "Escribe el precio con números, por ejemplo 159.99.") ||
    ((Number(valor) < 0.01 || Number(valor) > 999_999.99) &&
      "El precio debe estar entre Q0.01 y Q999,999.99.") ||
    (Number(Number(valor).toFixed(2)) !== Number(valor) && "El precio acepta hasta dos decimales."),
  inventario: (valor) =>
    (!valor && "Escribe el inventario con números, por ejemplo 12.") ||
    (!Number.isInteger(Number(valor)) && "El inventario debe ser un número entero.") ||
    ((Number(valor) < 0 || Number(valor) > 1_000_000) &&
      "El inventario debe estar entre 0 y 1,000,000."),
  sku: (valor) =>
    (!valor && "Escribe el SKU.") ||
    (!/^[A-Za-z0-9-]+$/.test(valor) && "El SKU solo acepta letras, números y guiones.") ||
    (valor.length > 30 && "El SKU acepta hasta 30 caracteres."),
};

/** Revisa los campos recibidos y devuelve solo los que están mal. */
export function revisar(datos: Record<string, string>): Errores {
  const errores: Errores = {};
  for (const [campo, valor] of Object.entries(datos)) {
    const error = reglas[campo]?.(valor);
    if (error) errores[campo] = error;
  }
  return errores;
}
