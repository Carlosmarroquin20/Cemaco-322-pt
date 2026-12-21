import { CANTIDAD_MAXIMA } from "./carrito";
import estilos from "./selector-de-cantidad.module.css";

const OPCIONES = Array.from({ length: CANTIDAD_MAXIMA }, (_, indice) => indice + 1);

type Props = {
  etiqueta: string;
  valor: number;
  alCambiar: (cantidad: number) => void;
  className?: string;
};

export function SelectorDeCantidad({ etiqueta, valor, alCambiar, className }: Props) {
  return (
    <span className={estilos.marco}>
      <select
        aria-label={etiqueta}
        value={valor}
        onChange={(evento) => alCambiar(Number(evento.currentTarget.value))}
        className={className ? `${className} ${estilos.select}` : estilos.select}
      >
        {OPCIONES.map((cantidad) => (
          <option key={cantidad} value={cantidad}>
            {cantidad}
          </option>
        ))}
      </select>
      <svg
        viewBox="0 0 16 16"
        width="14"
        height="14"
        fill="none"
        aria-hidden="true"
        className={estilos.flecha}
      >
        <path
          d="m4 6 4 4 4-4"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}
