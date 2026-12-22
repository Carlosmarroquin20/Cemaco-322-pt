"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

const CADA_15_SEGUNDOS = 15_000;

/** Vuelve a pedir la página para mostrar el avance sin recargarla. En una pestaña oculta no gasta peticiones. */
export function ActualizarSolo() {
  const router = useRouter();

  useEffect(() => {
    const reloj = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, CADA_15_SEGUNDOS);
    return () => clearInterval(reloj);
  }, [router]);

  return null;
}
