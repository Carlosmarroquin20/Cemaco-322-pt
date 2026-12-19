type Props = { producto: string; imagen: string; alt: string; lado: number };

export function ImagenDeProducto({ producto, imagen, alt, lado }: Props) {
  return (
    // biome-ignore lint/performance/noImgElement: el optimizador de Next.js no envía la sesión y recibiría un 401.
    <img
      src={`/api/panel/productos/${producto}/imagenes/${imagen}?miniatura=true`}
      alt={alt}
      width={lado}
      height={lado}
      loading="lazy"
    />
  );
}
