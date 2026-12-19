import estilos from "./formulario-producto.module.css";

type Props = {
  nombre: string;
  etiqueta: string;
  valor?: string | number;
  error?: string;
  tipo?: "texto" | "parrafo" | "numero";
};

export function Campo({ nombre, etiqueta, valor, error, tipo = "texto" }: Props) {
  const atributos = {
    id: nombre,
    name: nombre,
    defaultValue: valor,
    required: true,
    "aria-invalid": error !== undefined,
    "aria-describedby": error && `${nombre}-error`,
  };

  return (
    <div>
      <label htmlFor={nombre}>{etiqueta}</label>
      {tipo === "texto" && <input {...atributos} />}
      {tipo === "parrafo" && <textarea {...atributos} rows={6} />}
      {tipo === "numero" && <input {...atributos} type="number" min={0} />}
      {error && (
        <p id={`${nombre}-error`} className={estilos.error}>
          {error}
        </p>
      )}
    </div>
  );
}
