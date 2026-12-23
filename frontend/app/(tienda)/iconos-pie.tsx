type PropsIcono = {
  className?: string;
};

export function IconoTiendaPie({ className }: PropsIcono) {
  return (
    <svg
      viewBox="0 0 20 20"
      width="16"
      height="16"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M3 8.2 4.6 3.5h10.8L17 8.2V16a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8.2Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M3 8.2h14M8 17v-4.5h4V17"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function IconoCorreoPie({ className }: PropsIcono) {
  return (
    <svg
      viewBox="0 0 20 20"
      width="16"
      height="16"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect
        x="2.5"
        y="4.5"
        width="15"
        height="11"
        rx="1.8"
        stroke="currentColor"
        strokeWidth="1.6"
      />
      <path
        d="m3.5 5.8 6.5 4.9 6.5-4.9"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function IconoWhatsappPie({ className }: PropsIcono) {
  return (
    <svg
      viewBox="0 0 20 20"
      width="16"
      height="16"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M10 2.6a7.2 7.2 0 0 0-6.2 10.8L2.8 17.2l4-1A7.2 7.2 0 1 0 10 2.6Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M7.6 7.3c.2-.3.5-.3.7 0l.8 1.2c.1.2.1.5 0 .7l-.4.4a4.5 4.5 0 0 0 2 2l.4-.4c.2-.1.5-.1.7 0l1.2.8c.3.2.3.5 0 .7l-.5.5c-.6.5-1.5.5-2.4.1a7.4 7.4 0 0 1-3-3c-.4-.9-.4-1.8.1-2.4l.4-.6Z"
        fill="currentColor"
      />
    </svg>
  );
}

export function IconoTelefonoPie({ className }: PropsIcono) {
  return (
    <svg
      viewBox="0 0 20 20"
      width="16"
      height="16"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M4 11.2V10a6 6 0 1 1 12 0v1.2"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <rect x="2.8" y="10.4" width="3" height="4.8" rx="1.2" fill="currentColor" />
      <rect x="14.2" y="10.4" width="3" height="4.8" rx="1.2" fill="currentColor" />
      <path
        d="M15.5 15.2a2.5 2.5 0 0 1-2.5 2h-2"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function IconoChatPie({ className }: PropsIcono) {
  return (
    <svg
      viewBox="0 0 20 20"
      width="16"
      height="16"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M3 4.8A1.8 1.8 0 0 1 4.8 3h10.4A1.8 1.8 0 0 1 17 4.8v7.4a1.8 1.8 0 0 1-1.8 1.8H8.6L4.5 17v-3h-.2A1.3 1.3 0 0 1 3 12.7V4.8Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <circle cx="7.5" cy="8.5" r="0.9" fill="currentColor" />
      <circle cx="10" cy="8.5" r="0.9" fill="currentColor" />
      <circle cx="12.5" cy="8.5" r="0.9" fill="currentColor" />
    </svg>
  );
}

export function IconoTikTok({ className }: PropsIcono) {
  return (
    <svg
      viewBox="0 0 20 20"
      width="16"
      height="16"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M11.6 3.5v8.2a2.6 2.6 0 1 1-2-2.5V7.1a4.7 4.7 0 1 0 4.1 4.6V7.4c1 .7 2.1 1.1 3.3 1.1V6.3a3.6 3.6 0 0 1-3.3-2.8h-2.1Z"
        fill="currentColor"
      />
    </svg>
  );
}

export function IconoFacebook({ className }: PropsIcono) {
  return (
    <svg
      viewBox="0 0 20 20"
      width="16"
      height="16"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M11.4 17v-6.2h2.1l.3-2.4h-2.4V6.9c0-.7.2-1.2 1.2-1.2h1.3V3.5c-.2 0-1-.1-1.9-.1-1.9 0-3.1 1.1-3.1 3.2v1.8H6.8v2.4h2.1V17h2.5Z"
        fill="currentColor"
      />
    </svg>
  );
}

export function IconoInstagram({ className }: PropsIcono) {
  return (
    <svg
      viewBox="0 0 20 20"
      width="16"
      height="16"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect
        x="3.4"
        y="3.4"
        width="13.2"
        height="13.2"
        rx="3.8"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <circle cx="10" cy="10" r="3.1" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="13.9" cy="6.1" r="1" fill="currentColor" />
    </svg>
  );
}

export function IconoX({ className }: PropsIcono) {
  return (
    <svg
      viewBox="0 0 20 20"
      width="16"
      height="16"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M14.8 3.6h2.1l-4.6 5.3 5.4 7.5h-4.2l-3.3-4.5-3.9 4.5H4.2l4.9-5.6-5.2-7.2h4.3l3 4.1 3.6-4.1Zm-.7 11.5h1.2L7.5 4.8H6.2l7.9 10.3Z"
        fill="currentColor"
      />
    </svg>
  );
}

export function IconoYouTube({ className }: PropsIcono) {
  return (
    <svg
      viewBox="0 0 20 20"
      width="16"
      height="16"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M17.3 6.5a2.1 2.1 0 0 0-1.5-1.5C14.5 4.6 10 4.6 10 4.6s-4.5 0-5.8.4a2.1 2.1 0 0 0-1.5 1.5C2.4 7.8 2.4 10 2.4 10s0 2.2.3 3.5a2.1 2.1 0 0 0 1.5 1.5c1.3.4 5.8.4 5.8.4s4.5 0 5.8-.4a2.1 2.1 0 0 0 1.5-1.5c.3-1.3.3-3.5.3-3.5s0-2.2-.3-3.5ZM8.5 12.4V7.6l4 2.4-4 2.4Z"
        fill="currentColor"
      />
    </svg>
  );
}

export function IconoPinterest({ className }: PropsIcono) {
  return (
    <svg
      viewBox="0 0 20 20"
      width="16"
      height="16"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M10.2 3C6.3 3 4.3 5.7 4.3 8.1c0 1.4.6 2.7 1.8 3.2.2.1.3 0 .4-.2l.3-1.1c0-.2 0-.3-.1-.5-.4-.4-.6-1-.6-1.7 0-2.1 1.6-3.9 4.1-3.9 2.2 0 3.5 1.4 3.5 3.3 0 2.4-1.1 4.4-2.7 4.4-.9 0-1.5-.7-1.3-1.6.3-1 .8-2.2.8-2.9 0-.7-.4-1.2-1.1-1.2-.9 0-1.6.9-1.6 2.1 0 .8.3 1.3.3 1.3l-1.1 4.6c-.3 1.3-.1 2.9 0 3.1 0 .1.1.1.2 0 .1-.1 1.2-1.5 1.6-2.8l.6-2.2c.3.5 1.1 1 2 1 2.6 0 4.4-2.4 4.4-5.5C15.7 5.2 13.5 3 10.2 3Z"
        fill="currentColor"
      />
    </svg>
  );
}

export function SelloOpiniones({ className }: PropsIcono) {
  return (
    <svg
      viewBox="0 0 120 120"
      width="104"
      height="104"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <circle cx="60" cy="60" r="50" fill="#ffffff" stroke="#111111" strokeWidth="2" />
      <circle
        cx="60"
        cy="60"
        r="45.5"
        stroke="#111111"
        strokeWidth="1.2"
        strokeDasharray="1.8 2.8"
      />
      <text
        x="60"
        y="43"
        textAnchor="middle"
        fill="#000000"
        fontSize="24"
        fontWeight="800"
        fontFamily="sans-serif"
      >
        643K
      </text>
      <path
        d="M30 49.5 31.7 53l3.8.5-2.8 2.7.7 3.8-3.4-1.8-3.4 1.8.7-3.8-2.8-2.7 3.8-.5 1.7-3.5Zm15 0 1.7 3.5 3.8.5-2.8 2.7.7 3.8-3.4-1.8-3.4 1.8.7-3.8-2.8-2.7 3.8-.5 1.7-3.5Zm15 0 1.7 3.5 3.8.5-2.8 2.7.7 3.8-3.4-1.8-3.4 1.8.7-3.8-2.8-2.7 3.8-.5 1.7-3.5Zm15 0 1.7 3.5 3.8.5-2.8 2.7.7 3.8-3.4-1.8-3.4 1.8.7-3.8-2.8-2.7 3.8-.5 1.7-3.5Zm15 0 1.7 3.5 3.8.5-2.8 2.7.7 3.8-3.4-1.8-3.4 1.8.7-3.8-2.8-2.7 3.8-.5 1.7-3.5Z"
        fill="#f5c518"
      />
      <path
        d="M8 66h18v26H8l6-13-6-13Zm104 0H94v26h18l-6-13 6-13Z"
        fill="#ffffff"
        stroke="#111111"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <rect
        x="21"
        y="63"
        width="78"
        height="34"
        rx="2"
        fill="#ffffff"
        stroke="#111111"
        strokeWidth="1.8"
      />
      <text
        x="60"
        y="78"
        textAnchor="middle"
        fill="#000000"
        fontSize="13.5"
        fontWeight="800"
        fontFamily="sans-serif"
      >
        Opiniones
      </text>
      <text
        x="60"
        y="91"
        textAnchor="middle"
        fill="#000000"
        fontSize="11"
        fontWeight="700"
        fontFamily="sans-serif"
      >
        certificadas
      </text>
    </svg>
  );
}

export function SelloEmpresaB({ className }: PropsIcono) {
  return (
    <svg
      viewBox="0 0 74 114"
      width="62"
      height="96"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <text
        x="37"
        y="15"
        textAnchor="middle"
        fill="#ffffff"
        fontSize="13"
        fontWeight="700"
        fontFamily="sans-serif"
      >
        Empresa
      </text>
      <circle cx="37" cy="54" r="27.5" stroke="#ffffff" strokeWidth="3.2" />
      <text
        x="37"
        y="67"
        textAnchor="middle"
        fill="#ffffff"
        fontSize="38"
        fontWeight="700"
        fontFamily="sans-serif"
      >
        B
      </text>
      <text x="64" y="83" fill="#ffffff" fontSize="8" fontFamily="sans-serif">
        ®
      </text>
      <rect x="11" y="90" width="52" height="3.2" fill="#ffffff" />
      <text
        x="37"
        y="108"
        textAnchor="middle"
        fill="#ffffff"
        fontSize="12"
        fontWeight="700"
        fontFamily="sans-serif"
      >
        Certificada
      </text>
    </svg>
  );
}
