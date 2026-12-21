import type { Metadata } from "next";
import Link from "next/link";
import { leerTarjeta } from "../cuenta/consultar-cuenta";
import { TarjetaDemo } from "../cuenta/tarjeta-demo";
import { Migas } from "../migas";
import comunes from "../tienda.module.css";
import { leerOpcionesDeEntrega } from "./consultar-entregas";
import { FormularioDePago } from "./formulario-de-pago";
import estilos from "./pago.module.css";

export const metadata: Metadata = { title: "Pago | Cemaco 322 PT" };

export default async function Page() {
  const [tarjeta, opciones] = await Promise.all([leerTarjeta("/pago"), leerOpcionesDeEntrega()]);

  return (
    <main className={`${comunes.pagina} ${estilos.paginaPago}`}>
      <Migas
        pasos={[
          { texto: "Inicio", destino: "/" },
          { texto: "Mi carreta", destino: "/carrito" },
        ]}
        actual="Pago"
      />

      <header className={estilos.cabeceraPagina}>
        <div className={estilos.filaTituloPagina}>
          <h1 className={estilos.tituloPagina}>Pago</h1>
          <span className={estilos.etiquetaEntorno}>Tienda de demostración</span>
        </div>
        <p className={estilos.subtituloPagina}>
          Elige cómo recibir tu pedido y confirma el pago con tu Tarjeta Cemaco Demo.
        </p>
      </header>

      <div className={estilos.columnas}>
        <div className={estilos.columnaPrincipal}>
          <FormularioDePago opciones={opciones} />
        </div>

        {/* Aquí mismo, para poder copiar los datos sin salir del pago. */}
        <aside className={estilos.columnaLateral} aria-label="Tu tarjeta de prueba">
          <TarjetaDemo tarjeta={tarjeta} />

          <div className={estilos.tarjetaAyuda}>
            <p className={estilos.tituloAyuda}>¿Cómo completar el pago?</p>
            <p className={estilos.textoAyuda}>
              Pulsa <strong>Ver datos completos</strong> en tu tarjeta de prueba para consultar el
              número, vencimiento y CVV durante 30 segundos sin salir de esta página.
            </p>
            <Link href="/carrito" className={estilos.enlaceVolver}>
              Volver a mi carreta
            </Link>
          </div>
        </aside>
      </div>
    </main>
  );
}
