"use client";

import { useEffect, useState } from "react";

type Estado = "consultando" | "disponible" | "no disponible";

export function EstadoApi() {
  const [estado, setEstado] = useState<Estado>("consultando");

  useEffect(() => {
    const cancelacion = new AbortController();

    fetch("/api/health/live", { signal: cancelacion.signal })
      .then((respuesta) => setEstado(respuesta.ok ? "disponible" : "no disponible"))
      .catch(() => {
        if (!cancelacion.signal.aborted) setEstado("no disponible");
      });

    return () => cancelacion.abort();
  }, []);

  return <p aria-live="polite">API: {estado}</p>;
}
