import type { InputHTMLAttributes } from "react";
import estilos from "./pago.module.css";

type Props = InputHTMLAttributes<HTMLInputElement> & {
  name: string;
  etiqueta: string;
  error: string | undefined;
};

function IconoAlerta() {
  return (
    <svg
      viewBox="0 0 16 16"
      width="15"
      height="15"
      fill="none"
      aria-hidden="true"
      className={estilos.iconoAlerta}
    >
      <circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeWidth="1.5" />
      <path d="M8 4.6v4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="8" cy="11.2" r="0.9" fill="currentColor" />
    </svg>
  );
}

export function Campo({ etiqueta, error, className, ...input }: Props) {
  const idDelError = `error-${input.name}`;
  return (
    <div className={estilos.campo}>
      <label htmlFor={input.name} className={estilos.etiqueta}>
        {etiqueta}
      </label>
      <input
        {...input}
        id={input.name}
        className={className ? `${estilos.entrada} ${className}` : estilos.entrada}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? idDelError : undefined}
      />
      {error && (
        <p id={idDelError} className={estilos.errorCampo}>
          <IconoAlerta />
          {error}
        </p>
      )}
    </div>
  );
}
