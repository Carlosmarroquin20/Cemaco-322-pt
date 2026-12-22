import type { Metadata } from "next";
import Link from "next/link";
import { BotonSalir } from "../../boton-salir";
import { IconoCarrito, IconoUsuario } from "../iconos";
import { Migas } from "../migas";
import comunes from "../tienda.module.css";
import { leerCorreo, leerTarjeta } from "./consultar-cuenta";
import estilos from "./cuenta.module.css";
import { TarjetaDemo } from "./tarjeta-demo";

export const metadata: Metadata = { title: "Mi cuenta | Cemaco 322 PT" };

function IconoCatalogo() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true">
      <rect x="3.5" y="3.5" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.7" />
      <rect
        x="13.5"
        y="3.5"
        width="7"
        height="7"
        rx="1.5"
        stroke="currentColor"
        strokeWidth="1.7"
      />
      <rect
        x="3.5"
        y="13.5"
        width="7"
        height="7"
        rx="1.5"
        stroke="currentColor"
        strokeWidth="1.7"
      />
      <rect
        x="13.5"
        y="13.5"
        width="7"
        height="7"
        rx="1.5"
        stroke="currentColor"
        strokeWidth="1.7"
      />
    </svg>
  );
}

function IconoPedidos() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true">
      <path
        d="M4 8 12 4l8 4v8l-8 4-8-4V8Zm0 0 8 4 8-4M12 12v8"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IconoReclamos() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true">
      <path
        d="M4 5h16v11h-8l-5 4v-4H4V5Zm8 3v4m0 2v.01"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default async function Page() {
  // La tarjeta exige sesión: sin ella, lleva a iniciarla.
  const [tarjeta, correo] = await Promise.all([leerTarjeta(), leerCorreo()]);

  return (
    <main className={`${comunes.pagina} ${estilos.paginaCuenta}`}>
      <Migas pasos={[{ texto: "Inicio", destino: "/" }]} actual="Mi cuenta" />

      <header className={estilos.cabeceraCuenta}>
        <div className={estilos.identidad}>
          <span className={estilos.avatarCuenta} aria-hidden="true">
            <IconoUsuario />
          </span>
          <div className={estilos.datosUsuario}>
            <div className={estilos.filaTitulo}>
              <h1 className={estilos.tituloCuenta}>Mi cuenta</h1>
              <span className={estilos.estadoSesion}>
                <span className={estilos.puntoActivo} aria-hidden="true" />
                Sesión activa
              </span>
            </div>
            <p className={estilos.correoUsuario}>{correo}</p>
          </div>
        </div>
        <div className={estilos.zonaSalir}>
          <BotonSalir sesion="/api/cuenta/sesion" destino="/cuenta/entrar" />
        </div>
      </header>

      <div className={estilos.disenoCuenta}>
        <TarjetaDemo tarjeta={tarjeta} />

        <aside className={estilos.columnaLateral} aria-label="Accesos rápidos de tu cuenta">
          <section className={estilos.tarjetaLateral} aria-labelledby="titulo-accesos-cuenta">
            <h2 id="titulo-accesos-cuenta" className={estilos.tituloSeccion}>
              Accesos rápidos
            </h2>
            <div className={estilos.accesos}>
              <Link href="/cuenta/pedidos" className={estilos.acceso}>
                <span className={estilos.iconoAcceso} aria-hidden="true">
                  <IconoPedidos />
                </span>
                <span className={estilos.textoAcceso}>
                  <span className={estilos.tituloAcceso}>Mis pedidos</span>
                  <span className={estilos.descripcionAcceso}>
                    Mira tus compras y en qué va cada una.
                  </span>
                </span>
              </Link>

              <Link href="/cuenta/reclamos" className={estilos.acceso}>
                <span className={estilos.iconoAcceso} aria-hidden="true">
                  <IconoReclamos />
                </span>
                <span className={estilos.textoAcceso}>
                  <span className={estilos.tituloAcceso}>Mis reclamos</span>
                  <span className={estilos.descripcionAcceso}>
                    Cuéntanos un problema con una compra y mira la respuesta.
                  </span>
                </span>
              </Link>

              <Link href="/carrito" className={estilos.acceso}>
                <span className={estilos.iconoAcceso} aria-hidden="true">
                  <IconoCarrito />
                </span>
                <span className={estilos.textoAcceso}>
                  <span className={estilos.tituloAcceso}>Ver mi carreta</span>
                  <span className={estilos.descripcionAcceso}>
                    Revisa los productos que agregaste para comprar.
                  </span>
                </span>
              </Link>

              <Link href="/productos" className={estilos.acceso}>
                <span className={estilos.iconoAcceso} aria-hidden="true">
                  <IconoCatalogo />
                </span>
                <span className={estilos.textoAcceso}>
                  <span className={estilos.tituloAcceso}>Explorar productos</span>
                  <span className={estilos.descripcionAcceso}>
                    Descubre el catálogo de cocina y mesa disponible.
                  </span>
                </span>
              </Link>
            </div>
          </section>

          <section className={estilos.tarjetaLateral} aria-labelledby="titulo-seguridad-cuenta">
            <h2 id="titulo-seguridad-cuenta" className={estilos.tituloSeccion}>
              Cuenta de demostración
            </h2>
            <p className={estilos.notaSeguridad}>
              Esta cuenta funciona únicamente dentro de esta tienda de prueba. Por seguridad, los
              datos completos de tu tarjeta demo se ocultan automáticamente a los 30 segundos.
            </p>
          </section>
        </aside>
      </div>
    </main>
  );
}
