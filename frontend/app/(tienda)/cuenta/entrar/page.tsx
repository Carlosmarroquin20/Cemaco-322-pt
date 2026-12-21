import type { Metadata } from "next";
import Link from "next/link";
import { Migas } from "../../migas";
import comunes from "../../tienda.module.css";
import { conDestino, exigirSinSesion, leerDestino } from "../consultar-cuenta";
import estilos from "../cuenta.module.css";
import { FormularioDeCuenta } from "../formulario-de-cuenta";

export const metadata: Metadata = { title: "Iniciar sesión | Cemaco 322 PT" };

export default async function Page({ searchParams }: PageProps<"/cuenta/entrar">) {
  const destino = leerDestino((await searchParams).continuar);
  await exigirSinSesion(destino);

  return (
    <main className={`${comunes.pagina} ${estilos.paginaAcceso}`}>
      <Migas pasos={[{ texto: "Inicio", destino: "/" }]} actual="Iniciar sesión" />

      <section className={estilos.tarjetaAcceso} aria-labelledby="titulo-entrar">
        <div className={estilos.cabeceraAcceso}>
          <span className={estilos.etiquetaAcceso}>Cuenta de cliente</span>
          <h1 id="titulo-entrar" className={estilos.tituloAccesoPagina}>
            Iniciar sesión
          </h1>
          <p className={estilos.subtituloAcceso}>
            Accede a tu cuenta para consultar tu Tarjeta Cemaco Demo.
          </p>
        </div>

        <FormularioDeCuenta modo="entrar" destino={destino} />

        <div className={estilos.pieAcceso}>
          <p className={estilos.cambioModo}>
            ¿No tienes cuenta?{" "}
            <Link href={conDestino("/cuenta/crear", destino)}>Crear una cuenta</Link>
          </p>
          <p className={estilos.avisoOficial}>
            Prueba técnica. Este no es el sitio oficial de Cemaco.
          </p>
        </div>
      </section>
    </main>
  );
}
