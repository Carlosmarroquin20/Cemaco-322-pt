import { IconoAlerta } from "../iconos-panel";
import estilos from "./formulario-producto.module.css";

type Props = {
  nombre: string;
  etiqueta: string;
  valor?: string | number;
  error?: string;
  tipo?: "texto" | "parrafo" | "numero";
  /** Si se indican, se elige una de ellas en vez de escribir: el valor que se envía y el texto que se lee. */
  opciones?: Record<string, string>;
  /** No se puede escribir y no se envía con el formulario. */
  bloqueado?: boolean;
  /** Símbolo visual a la izquierda del campo, como "Q" para quetzales. */
  prefijo?: string;
  ejemplo?: string;
};

export function Campo({
  nombre,
  etiqueta,
  valor,
  error,
  tipo = "texto",
  opciones,
  bloqueado,
  prefijo,
  ejemplo,
}: Props) {
  const atributos = {
    id: nombre,
    name: nombre,
    defaultValue: valor,
    required: true,
    disabled: bloqueado,
    "aria-invalid": error !== undefined,
    "aria-describedby": error && `${nombre}-error`,
  };

  const esDecimal = nombre === "precio";
  const controlNumero = (
    // Sin soltar el campo, girar la rueda para mover la página cambiaría el número sin avisar.
    <input
      {...atributos}
      placeholder={ejemplo}
      type="number"
      min={0}
      step={esDecimal ? "0.01" : "1"}
      inputMode={esDecimal ? "decimal" : "numeric"}
      className={prefijo ? estilos.controlSinBorde : estilos.control}
      onWheel={(evento) => evento.currentTarget.blur()}
    />
  );

  return (
    <div className={estilos.campo}>
      <label htmlFor={nombre} className={estilos.etiqueta}>
        {etiqueta}
      </label>
      {opciones && (
        <div className={estilos.marcoSelect}>
          <select {...atributos} className={`${estilos.control} ${estilos.select}`}>
            <option value="">Elige una</option>
            {Object.entries(opciones).map(([clave, texto]) => (
              <option key={clave} value={clave}>
                {texto}
              </option>
            ))}
          </select>
          <svg
            viewBox="0 0 16 16"
            width="16"
            height="16"
            fill="none"
            aria-hidden="true"
            className={estilos.flechaSelect}
          >
            <path
              d="m4 6 4 4 4-4"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      )}
      {!opciones && tipo === "texto" && (
        <input {...atributos} placeholder={ejemplo} className={estilos.control} />
      )}
      {tipo === "parrafo" && (
        <textarea {...atributos} placeholder={ejemplo} rows={5} className={estilos.areaTexto} />
      )}
      {tipo === "numero" &&
        (prefijo ? (
          <div className={estilos.campoConPrefijo}>
            <span className={estilos.prefijo} aria-hidden="true">
              {prefijo}
            </span>
            {controlNumero}
          </div>
        ) : (
          controlNumero
        ))}
      {error && (
        <p id={`${nombre}-error`} className={estilos.error}>
          <IconoAlerta className={estilos.iconoAlerta} />
          {error}
        </p>
      )}
    </div>
  );
}
