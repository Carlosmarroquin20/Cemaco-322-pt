"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { formatearPrecio } from "../../precio";
import { MOTIVOS } from "../../reclamos";
import { type BorradorDeReclamo, guardarBorrador } from "../borrador-de-reclamo";
import { agregarAlCarrito } from "../carrito";
import { abrirPanelDelCarrito } from "../panel-del-carrito";
import estilos from "./asistente.module.css";
import {
  consultar,
  estaDisponible,
  MENSAJE_MAXIMO,
  type Mensaje,
  type Propuesta,
  productoDeLaRuta,
} from "./conversacion";

const AVISOS = {
  limite: "Enviaste muchos mensajes seguidos. Espera un momento y vuelve a intentarlo.",
  ocupado:
    "El asistente está atendiendo muchas consultas. Espera un momento y vuelve a intentarlo.",
  "no-disponible": "El asistente no está disponible por ahora. La tienda funciona con normalidad.",
  error: "No pudimos enviar tu mensaje. Intenta de nuevo.",
};

const PREGUNTAS_RAPIDAS = [
  "Ollas y sartenes",
  "Electrodomésticos bajo Q400",
  "Recomiéndame una vajilla",
];

const PREGUNTAS_DE_PRODUCTO = [
  "¿Qué me cuentas de este producto?",
  "Ollas y sartenes",
  "Electrodomésticos bajo Q400",
];

function IconoChispas({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      width="28"
      height="28"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M12.5 5.5 14.9 12.6 22 15 14.9 17.4 12.5 24.5 10.1 17.4 3 15 10.1 12.6 12.5 5.5Z"
        fill="#94d500"
      />
      <circle cx="23.5" cy="9.5" r="2.2" fill="#101e8d" />
      <path
        d="M24.2 15.8 25.4 19.2 28.8 20.4 25.4 21.6 24.2 25 23 21.6 19.6 20.4 23 19.2 24.2 15.8Z"
        fill="#101e8d"
      />
    </svg>
  );
}

function IconoAvatar() {
  return (
    <span className={estilos.avatar} aria-hidden="true">
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" aria-hidden="true">
        <path
          d="M10 4.5 11.7 9.3 16.5 11 11.7 12.7 10 17.5 8.3 12.7 3.5 11 8.3 9.3 10 4.5Z"
          fill="#ffffff"
        />
        <circle cx="17.8" cy="7.2" r="1.4" fill="#94d500" />
        <path
          d="M18.2 12.4 19 14.6 21.2 15.4 19 16.2 18.2 18.4 17.4 16.2 15.2 15.4 17.4 14.6 18.2 12.4Z"
          fill="#ffffff"
        />
      </svg>
    </span>
  );
}

function IconoCerrar() {
  return (
    <svg viewBox="0 0 20 20" width="18" height="18" fill="none" aria-hidden="true">
      <path
        d="M5 5l10 10M15 5 5 15"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

function IconoNuevaConversacion() {
  return (
    <svg viewBox="0 0 20 20" width="17" height="17" fill="none" aria-hidden="true">
      <path
        d="M16 10a6 6 0 1 1-1.76-4.24M16 4.5v3.2h-3.2"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IconoEnviar() {
  return (
    <svg viewBox="0 0 20 20" width="18" height="18" fill="none" aria-hidden="true">
      <path
        d="M10 15.5V4.5m0 0-4.2 4.2M10 4.5l4.2 4.2"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function TarjetasDePropuesta({
  propuesta,
  alAbrirProducto,
}: {
  propuesta: Propuesta;
  alAbrirProducto: () => void;
}) {
  const [agregados, setAgregados] = useState<string[]>([]);
  const [lleno, setLleno] = useState(false);

  const agregar = (productoId: string, cantidad: number) => {
    if (agregarAlCarrito(productoId, cantidad) === null) {
      setLleno(true);
      return;
    }
    setAgregados((antes) => [...antes, productoId]);
    abrirPanelDelCarrito();
  };

  return (
    <div className={estilos.propuesta}>
      <ul aria-label="Productos sugeridos" className={estilos.tarjetas}>
        {propuesta.lineas.map(({ productoId, nombre, precio, imagen, cantidad }) => {
          const yaAgregado = agregados.includes(productoId);
          return (
            <li key={productoId} className={estilos.tarjeta}>
              <span className={estilos.marcoFoto}>
                {/* biome-ignore lint/performance/noImgElement: la misma razón que en la tarjeta de un producto. */}
                <img
                  src={`/api/productos/${productoId}/imagenes/${imagen}?miniatura=true`}
                  alt=""
                  width={56}
                  height={56}
                  className={estilos.foto}
                />
              </span>
              <div className={estilos.cuerpoTarjeta}>
                <div className={estilos.datos}>
                  <Link
                    href={`/productos/${productoId}`}
                    className={estilos.nombre}
                    onClick={alAbrirProducto}
                  >
                    {nombre}
                  </Link>
                  <span className={estilos.precioTarjeta}>
                    {cantidad > 1 ? `${cantidad} × ` : ""}
                    {formatearPrecio(precio)}
                  </span>
                </div>
                <button
                  type="button"
                  className={yaAgregado ? estilos.agregado : estilos.agregar}
                  disabled={yaAgregado}
                  onClick={() => agregar(productoId, cantidad)}
                >
                  {yaAgregado ? "Agregado" : "Agregar al carrito"}
                </button>
              </div>
            </li>
          );
        })}
      </ul>
      <p className={estilos.total}>Total: {formatearPrecio(propuesta.total)}</p>
      {lleno && (
        <p role="alert" className={estilos.alertaTarjeta}>
          Tu carrito ya tiene el máximo de productos distintos.
        </p>
      )}
    </div>
  );
}

function IconoReclamo() {
  return (
    <svg viewBox="0 0 18 18" width="16" height="16" fill="none" aria-hidden="true">
      <path
        d="M3 4.2h12v8.2H9l-3.6 2.8v-2.8H3V4.2Zm6 2.2v2.6m0 1.6v.01"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function TarjetaDeReclamo({
  reclamo,
  alAbrir,
}: {
  reclamo: BorradorDeReclamo;
  alAbrir: () => void;
}) {
  return (
    <section aria-label="Reclamo sin enviar" className={estilos.tarjetaReclamo}>
      <div className={estilos.cabeceraReclamo}>
        <span className={estilos.tituloReclamo}>
          <IconoReclamo />
          <span className={estilos.motivoReclamo}>{MOTIVOS[reclamo.motivo]}</span>
        </span>
        <span className={estilos.etiquetaBorrador}>Sin enviar</span>
      </div>
      <p className={estilos.textoReclamo}>{reclamo.descripcion}</p>
      <Link
        href="/cuenta/reclamos/nuevo"
        prefetch={false}
        className={estilos.revisarReclamo}
        onClick={() => {
          guardarBorrador(reclamo);
          alAbrir();
        }}
      >
        Revisar y enviar
      </Link>
    </section>
  );
}

export function Asistente() {
  const ruta = usePathname();
  const router = useRouter();
  const productoActual = productoDeLaRuta(ruta);
  const [abierto, setAbierto] = useState(false);
  const [disponible, setDisponible] = useState<boolean>();
  const [mensajes, setMensajes] = useState<Mensaje[]>([]);
  const [texto, setTexto] = useState("");
  const [esperando, setEsperando] = useState(false);
  const [aviso, setAviso] = useState<keyof typeof AVISOS>();
  const campo = useRef<HTMLTextAreaElement>(null);
  const botonAbrir = useRef<HTMLButtonElement>(null);
  const botonCerrar = useRef<HTMLButtonElement>(null);
  const estuvoAbierto = useRef(false);
  const listaMensajes = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!abierto) {
      if (estuvoAbierto.current) {
        estuvoAbierto.current = false;
        botonAbrir.current?.focus();
      }
      return;
    }
    estuvoAbierto.current = true;
    // En pantallas táctiles evita desplegar el teclado virtual encima de las preguntas rápidas.
    const tactil = window.matchMedia?.("(pointer: coarse)").matches;
    if (tactil) botonCerrar.current?.focus();
    else campo.current?.focus();

    document.documentElement.classList.add("sin-scroll-asistente");
    const cerrarConEscape = (evento: KeyboardEvent) => {
      if (evento.key === "Escape") setAbierto(false);
    };
    window.addEventListener("keydown", cerrarConEscape);
    return () => {
      document.documentElement.classList.remove("sin-scroll-asistente");
      window.removeEventListener("keydown", cerrarConEscape);
    };
  }, [abierto]);

  useEffect(() => {
    if (abierto && disponible === undefined) estaDisponible().then(setDisponible);
  }, [abierto, disponible]);

  // Baja la conversación al último mensaje cuando llega una respuesta.
  // biome-ignore lint/correctness/useExhaustiveDependencies: desplaza al crecer la conversación o al escribir.
  useEffect(() => {
    const contenedor = listaMensajes.current;
    if (contenedor) contenedor.scrollTop = contenedor.scrollHeight;
  }, [mensajes.length, esperando]);

  // En celular el chat cubre casi toda la pantalla: se minimiza para dejar ver la página que se abrió.
  const cerrarEnCelular = () => {
    if (window.matchMedia?.("(max-width: 639px)").matches) setAbierto(false);
  };

  const enviarPregunta = async (textoPregunta: string) => {
    const pregunta = textoPregunta.trim();
    if (!pregunta || esperando || disponible === false) return;

    const conPregunta: Mensaje[] = [...mensajes, { rol: "cliente", texto: pregunta }];
    setMensajes(conPregunta);
    setTexto("");
    setAviso(undefined);
    setEsperando(true);
    const resultado = await consultar(conPregunta, productoActual);
    setEsperando(false);

    if (resultado.tipo === "respuesta") {
      setMensajes([...conPregunta, resultado.mensaje]);
      if (resultado.abrirProductoId) {
        router.push(`/productos/${resultado.abrirProductoId}`);
        cerrarEnCelular();
      }
      return;
    }
    // La pregunta vuelve al campo para no perderla.
    setMensajes(mensajes);
    setTexto(pregunta);
    setAviso(resultado.tipo);
    if (resultado.tipo === "no-disponible") setDisponible(false);
  };

  const enviar = async (evento: FormEvent) => {
    evento.preventDefault();
    await enviarPregunta(texto);
  };

  function reiniciarConversacion() {
    setMensajes([]);
    setTexto("");
    setAviso(undefined);
    campo.current?.focus();
  }

  if (!abierto) {
    return (
      <button
        ref={botonAbrir}
        type="button"
        aria-label="Asistente"
        title="Asistente IA"
        className={estilos.abrir}
        onClick={() => setAbierto(true)}
      >
        <IconoChispas className={estilos.iconoFlotante} />
        {mensajes.length > 0 && <span className={estilos.puntoConversacion} aria-hidden="true" />}
      </button>
    );
  }

  return (
    <section role="dialog" aria-labelledby="titulo-asistente" className={estilos.panel}>
      <header className={estilos.cabecera}>
        {mensajes.length > 0 && (
          <button
            type="button"
            aria-label="Nueva conversación"
            title="Nueva conversación"
            disabled={esperando}
            className={estilos.reiniciar}
            onClick={reiniciarConversacion}
          >
            <IconoNuevaConversacion />
          </button>
        )}
        <div className={estilos.marcaCabecera}>
          <IconoChispas className={estilos.iconoCabecera} />
          <h2 id="titulo-asistente" className={estilos.tituloCabecera}>
            Asistente IA
          </h2>
        </div>
        <button
          ref={botonCerrar}
          type="button"
          aria-label="Cerrar el asistente"
          className={estilos.cerrar}
          onClick={() => setAbierto(false)}
        >
          <IconoCerrar />
        </button>
      </header>

      <div ref={listaMensajes} aria-live="polite" className={estilos.mensajes}>
        {productoActual && (
          <p className={estilos.contextoProducto}>
            <span className={estilos.puntoContexto} aria-hidden="true" />
            Viendo este producto · Puedes preguntarme sobre él
          </p>
        )}

        <div className={estilos.filaAsistente}>
          <IconoAvatar />
          <p className={estilos.bienvenida}>
            ¡Hola! Soy el asistente de compras de la tienda. Te ayudo a encontrar productos,
            compararlos o armar una compra según tu presupuesto. Cuéntame, ¿qué estás buscando hoy?
          </p>
        </div>

        {mensajes.length === 0 && !esperando && disponible !== false && (
          <div className={estilos.sugeridas}>
            {(productoActual ? PREGUNTAS_DE_PRODUCTO : PREGUNTAS_RAPIDAS).map((pregunta) => (
              <button
                key={pregunta}
                type="button"
                className={estilos.chipSugerida}
                onClick={() => enviarPregunta(pregunta)}
              >
                {pregunta}
              </button>
            ))}
          </div>
        )}

        {mensajes.map((mensaje, indice) =>
          mensaje.rol === "cliente" ? (
            // Los mensajes solo se agregan al final: su posición no cambia.
            // biome-ignore lint/suspicious/noArrayIndexKey: ver arriba.
            <div key={indice} className={estilos.cliente}>
              <p>{mensaje.texto}</p>
            </div>
          ) : (
            // biome-ignore lint/suspicious/noArrayIndexKey: ver arriba.
            <div key={indice} className={estilos.filaAsistente}>
              <IconoAvatar />
              <div className={estilos.asistente}>
                <p>{mensaje.texto}</p>
                {mensaje.propuesta && (
                  <TarjetasDePropuesta
                    propuesta={mensaje.propuesta}
                    alAbrirProducto={cerrarEnCelular}
                  />
                )}
                {mensaje.reclamo && (
                  <TarjetaDeReclamo reclamo={mensaje.reclamo} alAbrir={cerrarEnCelular} />
                )}
              </div>
            </div>
          ),
        )}

        {esperando && (
          <div className={estilos.filaAsistente}>
            <span className={estilos.avatarPensando} aria-hidden="true">
              <IconoAvatar />
            </span>
            <p className={estilos.escribiendo}>
              <span className={estilos.puntos} aria-hidden="true">
                <span className={estilos.punto} />
                <span className={estilos.punto} />
                <span className={estilos.punto} />
              </span>
              <span>Pensando…</span>
            </p>
          </div>
        )}
      </div>

      {aviso && (
        <p role="alert" className={estilos.aviso}>
          {AVISOS[aviso]}
        </p>
      )}
      {disponible === false && !aviso && (
        <p role="alert" className={estilos.aviso}>
          {AVISOS["no-disponible"]}
        </p>
      )}

      <div className={estilos.pieFormulario}>
        <form onSubmit={enviar} className={estilos.formulario}>
          <label htmlFor="mensaje-al-asistente" className={estilos.oculto}>
            Tu mensaje
          </label>
          <textarea
            id="mensaje-al-asistente"
            ref={campo}
            value={texto}
            maxLength={MENSAJE_MAXIMO}
            rows={2}
            placeholder="Escribe una pregunta..."
            disabled={disponible === false}
            className={estilos.campoTexto}
            onChange={(evento) => setTexto(evento.target.value)}
            onKeyDown={(evento) => {
              if (evento.key === "Enter" && !evento.shiftKey && !evento.nativeEvent.isComposing) {
                enviar(evento);
              }
            }}
          />
          <button
            type="submit"
            aria-label="Enviar"
            title="Enviar"
            className={estilos.enviar}
            disabled={disponible === false || esperando || !texto.trim()}
          >
            <IconoEnviar />
          </button>
        </form>
        <div className={estilos.pieNotas}>
          <p className={estilos.nota}>
            No escribas datos personales. El asistente puede equivocarse: el precio vigente es el de
            las tarjetas y el carrito.
          </p>
          {texto.length >= 350 && (
            <span
              className={texto.length >= 460 ? estilos.contadorAlto : estilos.contador}
              aria-hidden="true"
            >
              {texto.length}/{MENSAJE_MAXIMO}
            </span>
          )}
        </div>
      </div>
    </section>
  );
}
