type Props = { enlaces: Record<string, string> };

/** El destino puede ser una ruta de cemaco.com, otra dirección, un correo o un teléfono. */
export function EnlacesDeCemaco({ enlaces }: Props) {
  return (
    <ul>
      {Object.entries(enlaces).map(([texto, destino]) => (
        <li key={texto}>
          <a href={new URL(destino, "https://www.cemaco.com").href}>{texto}</a>
        </li>
      ))}
    </ul>
  );
}
