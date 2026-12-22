export const SITIO_CEMACO = "https://www.cemaco.com";

/** Las páginas de servicio están en esta tienda; las demás rutas, en cemaco.com. */
export const resolverEnlace = (destino: string) =>
  destino.startsWith("/servicios/") ? destino : new URL(destino, SITIO_CEMACO).href;

type Props = { enlaces: Record<string, string> };

/** El destino puede ser una página de servicio, una ruta de cemaco.com, otra dirección, un correo o un teléfono. */
export function EnlacesDeCemaco({ enlaces }: Props) {
  return (
    <ul>
      {Object.entries(enlaces).map(([texto, destino]) => (
        <li key={texto}>
          <a href={resolverEnlace(destino)}>{texto}</a>
        </li>
      ))}
    </ul>
  );
}
