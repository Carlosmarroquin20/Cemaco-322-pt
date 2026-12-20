import { CANTIDAD_MAXIMA } from "./carrito";

const OPCIONES = Array.from({ length: CANTIDAD_MAXIMA }, (_, indice) => indice + 1);

type Props = {
  etiqueta: string;
  valor: number;
  alCambiar: (cantidad: number) => void;
  className?: string;
};

export function SelectorDeCantidad({ etiqueta, valor, alCambiar, className }: Props) {
  return (
    <select
      aria-label={etiqueta}
      value={valor}
      onChange={(evento) => alCambiar(Number(evento.currentTarget.value))}
      className={className}
    >
      {OPCIONES.map((cantidad) => (
        <option key={cantidad} value={cantidad}>
          {cantidad}
        </option>
      ))}
    </select>
  );
}
