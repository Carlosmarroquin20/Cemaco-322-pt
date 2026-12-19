"use client";

import estilos from "./mensaje.module.css";

export default function ErrorDePagina({ retry }: { retry: () => void }) {
  return (
    <main className={estilos.mensaje}>
      <h1>No se pudo cargar la página</h1>
      <p>El problema es nuestro y suele durar poco.</p>
      <button type="button" onClick={retry}>
        Intentar de nuevo
      </button>
    </main>
  );
}
