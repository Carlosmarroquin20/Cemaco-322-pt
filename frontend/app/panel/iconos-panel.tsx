type PropsIcono = {
  className?: string;
};

export function IconoUsuarioPanel({ className }: PropsIcono) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="24"
      height="24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <circle cx="12" cy="12" r="10" fill="currentColor" fillOpacity="0.2" />
      <circle cx="12" cy="9.4" r="3.1" fill="currentColor" />
      <path
        d="M6.8 18.2a6.4 6.4 0 0 1 10.4 0"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function IconoMas({ className }: PropsIcono) {
  return (
    <svg
      viewBox="0 0 16 16"
      width="15"
      height="15"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path d="M8 3.2v9.6M3.2 8h9.6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function IconoLupaPanel({ className }: PropsIcono) {
  return (
    <svg
      viewBox="0 0 20 20"
      width="17"
      height="17"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <circle cx="8.8" cy="8.8" r="5.6" stroke="currentColor" strokeWidth="1.7" />
      <path d="m13.2 13.2 3.8 3.8" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}

export function IconoLapiz({ className }: PropsIcono) {
  return (
    <svg
      viewBox="0 0 18 18"
      width="15"
      height="15"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M12.6 2.8a1.6 1.6 0 0 1 2.3 2.3l-8.2 8.2-3.2.8.8-3.2 8.3-8.1Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function IconoSinImagen({ className }: PropsIcono) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect x="3.5" y="5" width="17" height="14" rx="2.5" stroke="currentColor" strokeWidth="1.6" />
      <path
        d="m5 17 4.5-4.5 2.5 2.5 3-3 4 5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="m3 3 18 18" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function IconoFlechaIzquierda({ className }: PropsIcono) {
  return (
    <svg
      viewBox="0 0 16 16"
      width="15"
      height="15"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M12.5 8h-9m0 0 3.5-3.5M3.5 8 7 11.5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function IconoAlerta({ className }: PropsIcono) {
  return (
    <svg
      viewBox="0 0 16 16"
      width="15"
      height="15"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <circle cx="8" cy="8" r="7" fill="currentColor" />
      <path d="M8 4.4v4.2" stroke="#ffffff" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="8" cy="11.4" r="0.9" fill="#ffffff" />
    </svg>
  );
}

export function IconoSubirImagen({ className }: PropsIcono) {
  return (
    <svg
      viewBox="0 0 36 36"
      width="36"
      height="36"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M11.5 26.5h-1.8a5.7 5.7 0 0 1-.8-11.3 8.2 8.2 0 0 1 15.8-1.6 6.2 6.2 0 0 1 1.6 12.2h-1.8"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M18 28.5v-11m0 0-4 4m4-4 4 4"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
