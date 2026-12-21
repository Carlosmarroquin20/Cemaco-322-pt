import type { Metadata } from "next";
import Link from "next/link";
import { Migas } from "../../migas";
import comunes from "../../tienda.module.css";
import { conDestino, exigirSinSesion, leerDestino } from "../consultar-cuenta";
import estilos from "../cuenta.module.css";
import { FormularioDeCuenta } from "../formulario-de-cuenta";

export const metadata: Metadata = { title: "Crear cuenta | Cemaco 322 PT" };

export default async function Page({ searchParams }: PageProps<"/cuenta/crear">) {
  const destino = leerDestino((await searchParams).continuar);
  await exigirSinSesion(destino);

  return (
    <main className={`${comunes.pagina} ${estilos.paginaAcceso}`}>
      <Migas pasos={[{ texto: "Inicio", destino: "/" }]} actual="Crear cuenta" />

      <section className={estilos.tarjetaAcceso} aria-labelledby="titulo-crear">
        <div className={estilos.cabeceraAcceso}>
          <span className={estilos.etiquetaAcceso}>Registro de prueba</span>
          <h1 id="titulo-crear" className={estilos.tituloAccesoPagina}>
            Crear cuenta
          </h1>
          <p className={estilos.bannerDemo}>
            Recibirás una Tarjeta Cemaco Demo con saldo de prueba. Este no es el sitio oficial de
            Cemaco: no uses tu cuenta real.
          </p>
        </div>

        <FormularioDeCuenta modo="crear" destino={destino} />

        <div className={estilos.pieAcceso}>
          <p className={estilos.cambioModo}>
            ¿Ya tienes cuenta?{" "}
            <Link href={conDestino("/cuenta/entrar", destino)}>Iniciar sesión</Link>
          </p>
        </div>
      </section>
    </main>
  );
}
