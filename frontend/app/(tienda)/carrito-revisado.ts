import { useEffect, useState } from "react";
import { interpretarCarrito, quitarDelCarrito, useCarritoGuardado } from "./carrito";

export type LineaRevisada = {
  productoId: string;
  nombre: string;
  precio: number;
  imagen: string;
  cantidad: number;
  subtotal: number;
};

export type CarritoRevisado = { lineas: LineaRevisada[]; noDisponibles: string[]; total: number };

/**
 * El carrito guardado con los precios de la API. Cada cambio los vuelve a pedir: así siempre son los de ahora y no los
 * de cuando se agregó. Lo que ya no se vende se quita del carrito.
 */
export function useCarritoRevisado(activo = true) {
  const guardado = useCarritoGuardado();
  const [revisado, setRevisado] = useState<CarritoRevisado>();
  const [fallo, setFallo] = useState(false);
  const [intento, setIntento] = useState(0);
  const [quitados, setQuitados] = useState(0);

  // Al abrir otra vez el panel del carrito, los avisos anteriores ya no aplican.
  useEffect(() => {
    if (!activo) return;
    setFallo(false);
    setQuitados(0);
  }, [activo]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: intento solo sirve para volver a pedirlos.
  useEffect(() => {
    const lineas = interpretarCarrito(guardado);
    if (!activo || lineas.length === 0) return;

    const consulta = new AbortController();
    fetch("/api/carrito", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lineas }),
      signal: consulta.signal,
    })
      .then((respuesta) => (respuesta.ok ? respuesta.json() : Promise.reject()))
      .then((carrito: CarritoRevisado) => {
        setFallo(false);
        setRevisado(carrito);
        if (carrito.noDisponibles.length > 0) {
          setQuitados((antes) => antes + carrito.noDisponibles.length);
          quitarDelCarrito(...carrito.noDisponibles);
        }
      })
      .catch(() => {
        if (!consulta.signal.aborted) setFallo(true);
      });
    return () => consulta.abort();
  }, [activo, guardado, intento]);

  return {
    guardado,
    revisado,
    fallo,
    quitados,
    revisarDeNuevo: () => setIntento((antes) => antes + 1),
  };
}
