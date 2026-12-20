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
};

export function Campo({
  nombre,
  etiqueta,
  valor,
  error,
  tipo = "texto",
  opciones,
  bloqueado,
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

  return (
    <div>
      <label htmlFor={nombre}>{etiqueta}</label>
      {opciones && (
        <select {...atributos}>
          <option value="">Elige una</option>
          {Object.entries(opciones).map(([clave, texto]) => (
            <option key={clave} value={clave}>
              {texto}
            </option>
          ))}
        </select>
      )}
      {!opciones && tipo === "texto" && <input {...atributos} />}
      {tipo === "parrafo" && <textarea {...atributos} rows={6} />}
      {tipo === "numero" && (
        // Sin soltar el campo, girar la rueda para mover la página cambiaría el número sin avisar.
        <input
          {...atributos}
          type="number"
          min={0}
          onWheel={(evento) => evento.currentTarget.blur()}
        />
      )}
      {error && (
        <p id={`${nombre}-error`} className={estilos.error}>
          {error}
        </p>
      )}
    </div>
  );
}
