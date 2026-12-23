import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { consultar } from "../consultar";
import { Encabezado } from "../encabezado";
import comunes from "../panel.module.css";
import { exigirSesion } from "../sesion";
import { BotonSuspender } from "./boton-suspender";
import { FormularioDeUsuario } from "./formulario-de-usuario";
import type { Usuario } from "./usuario";
import estilos from "./usuarios.module.css";

export const metadata: Metadata = { title: "Usuarios | Cemaco 322 PT" };

function IconoNuevoUsuario() {
  return (
    <svg viewBox="0 0 22 22" width="20" height="20" fill="none" aria-hidden="true">
      <circle cx="9" cy="7.5" r="3.2" stroke="currentColor" strokeWidth="1.6" />
      <path
        d="M3.5 17.5c.7-3 2.8-4.5 5.5-4.5s4.8 1.5 5.5 4.5M16.5 7.5v5M14 10h5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

function IconoRelojPequeno() {
  return (
    <svg viewBox="0 0 16 16" width="13" height="13" fill="none" aria-hidden="true">
      <circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.4" />
      <path
        d="M8 5v3.2l2.1 1.3"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default async function Page() {
  const sesion = await exigirSesion();
  // La API también lo rechaza. Aquí evita mostrar un error a quien escribió la dirección.
  if (sesion.rol !== "Administrador") notFound();
  const usuarios = await consultar<Usuario[]>("/usuarios");

  const suspendidos = usuarios.filter((u) => u.suspendido).length;
  const activos = usuarios.length - suspendidos;

  return (
    <div className={comunes.fondoPanel}>
      <Encabezado sesion={sesion} actual="usuarios" />
      <main className={comunes.contenido}>
        <div className={comunes.titulo}>
          <div>
            <h1 className={comunes.encabezadoPagina}>
              Usuarios <span className={comunes.contador}>{usuarios.length}</span>
            </h1>
            <p className={comunes.subtitulo}>
              Quién puede entrar al panel. No se eliminan, para conservar quién hizo cada cambio.
            </p>
          </div>
        </div>

        <section aria-label="Resumen de usuarios" className={estilos.resumenUsuarios}>
          <div className={comunes.tarjetaKpi}>
            <span className={comunes.etiquetaKpi}>Total personal</span>
            <strong className={comunes.valorKpi}>{usuarios.length}</strong>
          </div>
          <div className={comunes.tarjetaKpi}>
            <span className={comunes.etiquetaKpi}>
              <span className={comunes.puntoPublicado} aria-hidden="true" />
              Activos
            </span>
            <strong className={comunes.valorKpi}>{activos}</strong>
          </div>
          <div className={comunes.tarjetaKpi}>
            <span className={comunes.etiquetaKpi}>
              <span className={estilos.puntoSuspendido} aria-hidden="true" />
              Suspendidos
            </span>
            <strong className={comunes.valorKpi}>{suspendidos}</strong>
          </div>
        </section>

        <div className={estilos.diseno}>
          <section
            className={`${estilos.tarjeta} ${estilos.tarjetaDestacada}`}
            aria-labelledby="titulo-nuevo-usuario"
          >
            <div className={estilos.cabeceraTarjeta}>
              <div className={estilos.tituloConIcono}>
                <span className={estilos.iconoTarjeta} aria-hidden="true">
                  <IconoNuevoUsuario />
                </span>
                <div>
                  <h2 id="titulo-nuevo-usuario">Agregar colaborador</h2>
                  <p className={estilos.subtituloTarjeta}>
                    Acceso inmediato con rol de Colaborador
                  </p>
                </div>
              </div>
            </div>
            <FormularioDeUsuario />
          </section>

          <section className={estilos.tarjeta} aria-labelledby="titulo-lista-usuarios">
            <div className={estilos.cabeceraTarjeta}>
              <h2 id="titulo-lista-usuarios">Personal del panel</h2>
              <span className={estilos.contadorSeccion}>
                {usuarios.length} {usuarios.length === 1 ? "cuenta" : "cuentas"}
              </span>
            </div>
            <ul className={estilos.lista}>
              {usuarios.map((usuario) => {
                const inicial = usuario.correo.trim().charAt(0).toUpperCase() || "U";
                return (
                  <li
                    key={usuario.id}
                    className={estilos.fila}
                    data-suspendido={usuario.suspendido ? "" : undefined}
                  >
                    <span
                      className={estilos.avatarUsuario}
                      data-rol={usuario.rol}
                      data-suspendido={usuario.suspendido ? "" : undefined}
                      aria-hidden="true"
                    >
                      {inicial}
                    </span>
                    <div className={estilos.datos}>
                      <strong className={estilos.correo}>{usuario.correo}</strong>
                      <div className={estilos.metaUsuario}>
                        <span className={estilos.etiquetaRol} data-rol={usuario.rol}>
                          {usuario.rol === "Administrador" && (
                            <span className={estilos.puntoRolAdmin} aria-hidden="true" />
                          )}
                          {usuario.rol}
                        </span>
                        <Link
                          href={`/panel/historial?elemento=${usuario.id}`}
                          prefetch={false}
                          className={estilos.enlaceHistorial}
                        >
                          <IconoRelojPequeno />
                          <span>Ver historial</span>
                        </Link>
                      </div>
                    </div>
                    <div className={estilos.accionesFila}>
                      <span
                        className={estilos.estado}
                        data-suspendido={usuario.suspendido ? "" : undefined}
                      >
                        <span className={estilos.puntoEstado} aria-hidden="true" />
                        {usuario.suspendido ? "Suspendido" : "Activo"}
                      </span>
                      {usuario.rol === "Colaborador" && <BotonSuspender usuario={usuario} />}
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>
      </main>
    </div>
  );
}
