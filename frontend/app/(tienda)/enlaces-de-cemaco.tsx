export const SITIO_CEMACO = "https://www.cemaco.com";

type Props = { enlaces: Record<string, string> };

/** El destino puede ser una ruta de cemaco.com, otra dirección, un correo o un teléfono. */
export function EnlacesDeCemaco({ enlaces }: Props) {
  return (
    <ul>
      {Object.entries(enlaces).map(([texto, destino]) => (
        <li key={texto}>
          <a href={new URL(destino, SITIO_CEMACO).href}>{texto}</a>
        </li>
      ))}
    </ul>
  );
}
