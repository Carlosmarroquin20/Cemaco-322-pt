"use client";

import Link from "next/link";
import { type FormEvent, useState } from "react";
import { enviar, leerProblema, type Problema } from "../../enviar";
import { formatearPrecio } from "../../precio";
import { interpretarCarrito, vaciarCarrito } from "../carrito";
import { useCarritoRevisado } from "../carrito-revisado";
import { leerIntento, olvidarIntento } from "../intento-de-pago";
import { Campo } from "./campo";
import type { OpcionesDeEntrega } from "./consultar-entregas";
import estilos from "./pago.module.css";

function IconoEnvio() {
  return (
    <svg viewBox="0 0 20 20" width="18" height="18" fill="none" aria-hidden="true">
      <path
        d="M2.5 5.5h9.5v8H2.5v-8Zm9.5 2.5h3.2l2.3 2.5v3h-5.5V8Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <circle
        cx="5.8"
        cy="14.2"
        r="1.6"
        fill="var(--fondo)"
        stroke="currentColor"
        strokeWidth="1.4"
      />
      <circle
        cx="14.5"
        cy="14.2"
        r="1.6"
        fill="var(--fondo)"
        stroke="currentColor"
        strokeWidth="1.4"
      />
    </svg>
  );
}

function IconoTienda() {
  return (
    <svg viewBox="0 0 20 20" width="18" height="18" fill="none" aria-hidden="true">
      <path
        d="M3.5 8.5V16h13V8.5M2.5 8.5l1.3-4h12.4l1.3 4H2.5ZM8 16v-4.2h4V16"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IconoEscudoAviso() {
  return (
    <svg
      viewBox="0 0 20 20"
      width="18"
      height="18"
      fill="none"
      aria-hidden="true"
      className={estilos.iconoAviso}
    >
      <path
        d="M10 2.5 4 5v4.6c0 3.7 2.5 6.8 6 7.9 3.5-1.1 6-4.2 6-7.9V5l-6-2.5Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path d="M10 6.8v3.7" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="10" cy="13.2" r="0.9" fill="currentColor" />
    </svg>
  );
}

function IconoFlechaSelect() {
  return (
    <svg
      viewBox="0 0 16 16"
      width="16"
      height="16"
      fill="none"
      aria-hidden="true"
      className={estilos.flechaSelect}
    >
      <path
        d="M4.2 6.2 8 10l3.8-3.8"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IconoAlerta() {
  return (
    <svg
      viewBox="0 0 16 16"
      width="16"
      height="16"
      fill="none"
      aria-hidden="true"
      className={estilos.iconoAlerta}
    >
      <circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeWidth="1.5" />
      <path d="M8 4.6v4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="8" cy="11.2" r="0.9" fill="currentColor" />
    </svg>
  );
}

function IconoCandado() {
  return (
    <svg viewBox="0 0 20 20" width="16" height="16" fill="none" aria-hidden="true">
      <rect x="4" y="9" width="12" height="8" rx="2" stroke="currentColor" strokeWidth="1.6" />
      <path
        d="M6.8 9V6.8a3.2 3.2 0 1 1 6.4 0V9"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function FormularioDePago({ opciones }: { opciones: OpcionesDeEntrega }) {
  const { guardado, revisado, fallo, quitados, revisarDeNuevo } = useCarritoRevisado();
  const [aDomicilio, setADomicilio] = useState(true);
  const [problema, setProblema] = useState<Problema>();
  const [enviando, setEnviando] = useState(false);
  const lineas = interpretarCarrito(guardado);
  const errores = problema?.campos ?? {};

  // En el servidor no se sabe qué hay guardado.
  if (guardado === undefined) return null;

  // Al pagar se vacía el carrito, un instante antes de pasar al pedido.
  if (lineas.length === 0)
    return enviando ? (
      <div role="status" className={estilos.estadoCaja}>
        <span className={estilos.puntoProcesando} aria-hidden="true" />
        <p className={estilos.textoEstado}>Recibimos tu pago. Abriendo tu pedido…</p>
      </div>
    ) : (
      <div className={estilos.vacio}>
        <p className={estilos.textoVacio}>Tu carrito está vacío.</p>
        <p className={estilos.subtextoVacio}>
          Agrega productos de cocina y mesa a tu carreta antes de realizar el pago.
        </p>
        <Link href="/productos" className={estilos.botonEnlace}>
          Ver productos
        </Link>
      </div>
    );

  if (fallo)
    return (
      <div role="alert" className={estilos.vacio}>
        <p className={estilos.textoVacio}>No pudimos cargar los precios del carrito.</p>
        <button type="button" className={estilos.botonReintentar} onClick={revisarDeNuevo}>
          Intentar de nuevo
        </button>
      </div>
    );

  if (!revisado)
    return (
      <div className={estilos.estadoCaja}>
        <p className={estilos.cargando}>Cargando el pedido…</p>
      </div>
    );

  const envio = aDomicilio ? opciones.costoADomicilio : 0;
  const total = revisado.total + envio;

  async function pagar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const datos = new FormData(evento.currentTarget);
    const leer = (campo: string) => String(datos.get(campo) ?? "").trim();
    const soloDigitos = (campo: string) => leer(campo).replace(/[\s-]/g, "");
    setProblema(undefined);
    setEnviando(true);

    const respuesta = await enviar("POST", "/api/cuenta/pedidos", {
      intento: leerIntento(guardado ?? ""),
      lineas,
      entrega: {
        recibe: leer("recibe"),
        telefono: soloDigitos("telefono"),
        direccion: aDomicilio ? leer("direccion") || null : null,
        tienda: aDomicilio ? null : leer("tienda"),
      },
      tarjeta: { numero: soloDigitos("numero"), vence: leer("vence"), cvv: leer("cvv") },
      // La API calcula el suyo. Este sirve para que no cobre un total distinto del que se ve aquí.
      total: Number(total.toFixed(2)),
    }).catch(() => null);

    if (respuesta?.ok) {
      const { id } = await respuesta.json();
      vaciarCarrito();
      olvidarIntento();
      // Carga completa: así el botón Atrás no regresa a un pago ya hecho.
      location.replace(`/cuenta/pedidos/${id}`);
      return;
    }

    setProblema(
      await leerProblema(
        respuesta,
        "No pudimos confirmar el pago. Intenta de nuevo: si ya se había cobrado, no se cobra otra vez.",
      ),
    );
    // 409: cambió el precio o falta un producto. Se vuelve a pedir el carrito para mostrar lo de ahora.
    if (respuesta?.status === 409) revisarDeNuevo();
    setEnviando(false);
  }

  return (
    <form method="post" onSubmit={pagar} noValidate className={estilos.formulario}>
      {quitados > 0 && (
        <p role="status" className={estilos.avisoQuitados}>
          Quitamos lo que ya no está disponible. Revisa tu pedido.
        </p>
      )}

      <fieldset className={estilos.grupo}>
        <legend className={estilos.leyenda}>
          <span className={estilos.paso} aria-hidden="true">
            1
          </span>
          Entrega
        </legend>

        <div className={estilos.cuerpoGrupo}>
          <div className={estilos.opcionesEntrega}>
            <label className={estilos.opcion}>
              <input
                type="radio"
                name="tipo"
                checked={aDomicilio}
                onChange={() => setADomicilio(true)}
                className={estilos.radio}
              />
              <span className={estilos.iconoOpcion} aria-hidden="true">
                <IconoEnvio />
              </span>
              <span className={estilos.textoOpcion}>
                A domicilio ({formatearPrecio(opciones.costoADomicilio)})
              </span>
            </label>

            <label className={estilos.opcion}>
              <input
                type="radio"
                name="tipo"
                checked={!aDomicilio}
                onChange={() => setADomicilio(false)}
                className={estilos.radio}
              />
              <span className={estilos.iconoOpcion} aria-hidden="true">
                <IconoTienda />
              </span>
              <span className={estilos.textoOpcion}>Recoger en tienda (gratis)</span>
            </label>
          </div>

          <div className={estilos.filaCampos}>
            <Campo
              name="recibe"
              etiqueta="Quién recibe"
              autoComplete="name"
              placeholder="Nombre y apellido"
              maxLength={100}
              required
              error={errores["entrega.recibe"]}
            />
            <Campo
              name="telefono"
              etiqueta="Teléfono"
              type="tel"
              autoComplete="tel-national"
              placeholder="Ej. 5555-1234"
              maxLength={12}
              required
              error={errores["entrega.telefono"]}
            />
          </div>

          {aDomicilio ? (
            <Campo
              name="direccion"
              etiqueta="Dirección"
              autoComplete="street-address"
              placeholder="Zona, calle, avenida y referencias"
              maxLength={200}
              required
              error={errores["entrega.direccion"]}
            />
          ) : (
            <div className={estilos.campo}>
              <label htmlFor="tienda" className={estilos.etiqueta}>
                Tienda
              </label>
              <div className={estilos.envolturaSelect}>
                <select id="tienda" name="tienda" className={estilos.select}>
                  {opciones.tiendas.map(({ nombre, direccion }) => (
                    <option key={nombre} value={nombre}>
                      {nombre}: {direccion}
                    </option>
                  ))}
                </select>
                <IconoFlechaSelect />
              </div>
            </div>
          )}
        </div>
      </fieldset>

      {/* Sin autocompletar: el navegador ofrecería las tarjetas reales de la persona. */}
      <fieldset className={estilos.grupo}>
        <legend className={estilos.leyenda}>
          <span className={estilos.paso} aria-hidden="true">
            2
          </span>
          Tarjeta Cemaco Demo
        </legend>

        <div className={estilos.cuerpoGrupo}>
          <p className={estilos.avisoDemo}>
            <IconoEscudoAviso />
            <span>
              Solo se acepta la tarjeta de tu cuenta. No escribas los datos de una tarjeta real.
            </span>
          </p>

          <Campo
            name="numero"
            etiqueta="Número de la tarjeta"
            inputMode="numeric"
            autoComplete="off"
            placeholder="9322 0000 0000 0000"
            maxLength={19}
            required
            className={estilos.entradaTabular}
            error={errores["tarjeta.numero"]}
          />

          <div className={estilos.filaCampos}>
            <Campo
              name="vence"
              etiqueta="Vencimiento (MM/AA)"
              autoComplete="off"
              placeholder="MM/AA"
              maxLength={5}
              required
              className={estilos.entradaTabular}
              error={errores["tarjeta.vence"]}
            />
            <Campo
              name="cvv"
              etiqueta="CVV"
              inputMode="numeric"
              autoComplete="off"
              placeholder="000"
              maxLength={3}
              required
              className={estilos.entradaTabular}
              error={errores["tarjeta.cvv"]}
            />
          </div>
        </div>
      </fieldset>

      <section aria-labelledby="titulo-resumen" className={estilos.resumenPedido}>
        <div className={estilos.cabeceraResumen}>
          <h2 id="titulo-resumen" className={estilos.tituloResumen}>
            <span className={estilos.paso} aria-hidden="true">
              3
            </span>
            Tu pedido
          </h2>
          <Link href="/carrito" className={estilos.editarCarreta}>
            Editar carreta
          </Link>
        </div>

        <ul className={estilos.lineas}>
          {revisado.lineas.map(({ productoId, nombre, precio, imagen, cantidad, subtotal }) => (
            <li key={productoId} className={estilos.lineaProducto}>
              <div className={estilos.detalleLinea}>
                <span className={estilos.marcoImagen}>
                  {/* biome-ignore lint/performance/noImgElement: la misma razón que en la tarjeta de un producto. */}
                  <img
                    src={`/api/productos/${productoId}/imagenes/${imagen}?miniatura=true`}
                    alt=""
                    width={52}
                    height={52}
                    className={estilos.imagen}
                  />
                </span>
                <div className={estilos.infoLinea}>
                  <span className={estilos.nombreProducto}>{nombre}</span>
                  <span className={estilos.cantidadPrecio}>
                    {cantidad} × {formatearPrecio(precio)}
                  </span>
                </div>
              </div>
              <span className={estilos.subtotalLinea}>{formatearPrecio(subtotal)}</span>
            </li>
          ))}
        </ul>

        <div className={estilos.desglose}>
          <div className={estilos.filaResumen}>
            <span>Subtotal</span>
            <span>{formatearPrecio(revisado.total)}</span>
          </div>
          <div className={estilos.filaResumen}>
            <span className={estilos.etiquetaEnvio}>
              Envío
              {!aDomicilio && <span className={estilos.etiquetaGratis}>Gratis</span>}
            </span>
            <span>{formatearPrecio(envio)}</span>
          </div>
          <p className={estilos.total}>
            <span>Total</span>
            <strong>{formatearPrecio(total)}</strong>
          </p>
        </div>

        {problema && (
          <p role="alert" className={estilos.alertaGeneral}>
            <IconoAlerta />
            {problema.mensaje}
          </p>
        )}

        <button type="submit" disabled={enviando} className={estilos.botonPagar}>
          <IconoCandado />
          {enviando ? "Pagando..." : `Pagar ${formatearPrecio(total)}`}
        </button>
      </section>
    </form>
  );
}
