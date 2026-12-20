import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const correo = process.env.PANEL_CORREO?.trim();
const contrasena = process.env.PANEL_CONTRASENA;

if (!correo) {
  console.error("Falta la variable de entorno PANEL_CORREO.");
  process.exit(1);
}

if (!contrasena) {
  console.error("Falta la variable de entorno PANEL_CONTRASENA.");
  process.exit(1);
}

const baseUrl = (process.env.TIENDA_URL?.trim() || "http://127.0.0.1:3000").replace(/\/+$/, "");
const carpetaActual = path.dirname(fileURLToPath(import.meta.url));
const rutaProductos = path.join(carpetaActual, "productos.json");
const carpetaImagenes = path.join(carpetaActual, "imagenes");

const cookies = new Map();

function guardarCookies(respuesta) {
  for (const cabecera of respuesta.headers.getSetCookie()) {
    const [par, ...atributos] = cabecera.split(";");
    const indice = par.indexOf("=");
    if (indice <= 0) continue;

    const nombre = par.slice(0, indice).trim();
    const valor = par.slice(indice + 1).trim();
    const expiro = atributos.some((atributo) => atributo.trim().toLowerCase() === "max-age=0");

    if (!valor || expiro) cookies.delete(nombre);
    else cookies.set(nombre, valor);
  }
}

function cabeceraCookies() {
  return [...cookies.entries()].map(([nombre, valor]) => `${nombre}=${valor}`).join("; ");
}

async function pedir(ruta, opciones = {}) {
  const cabeceras = new Headers(opciones.headers);
  const textoCookies = cabeceraCookies();
  if (textoCookies) cabeceras.set("Cookie", textoCookies);

  const respuesta = await fetch(`${baseUrl}${ruta}`, { ...opciones, headers: cabeceras });
  guardarCookies(respuesta);
  return respuesta;
}

async function leerErrorApi(respuesta) {
  try {
    const problema = await respuesta.json();
    if (problema?.errors && typeof problema.errors === "object") {
      return Object.entries(problema.errors)
        .map(([campo, mensajes]) => `${campo}: ${[].concat(mensajes).join(", ")}`)
        .join(" | ");
    }
    if (problema?.detail) return String(problema.detail);
  } catch {
    // La respuesta no traía JSON de ProblemDetails.
  }
  return `La API respondió ${respuesta.status}.`;
}

async function obtenerTokenCsrf() {
  const respuesta = await pedir("/api/panel/csrf");
  if (!respuesta.ok) {
    throw new Error(`No se pudo obtener el token CSRF: ${await leerErrorApi(respuesta)}`);
  }
  const { token } = await respuesta.json();
  if (!token) throw new Error("La API no devolvió un token CSRF.");
  return token;
}

async function iniciarSesion() {
  const token = await obtenerTokenCsrf();
  const respuesta = await pedir("/api/panel/sesion", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      RequestVerificationToken: token,
    },
    body: JSON.stringify({ correo, contrasena }),
  });

  if (respuesta.status !== 204) {
    throw new Error(`No se pudo iniciar sesión: ${await leerErrorApi(respuesta)}`);
  }
}

async function leerCategorias() {
  const respuesta = await pedir("/api/panel/categorias");
  if (!respuesta.ok) {
    throw new Error(`No se pudieron leer las categorías: ${await leerErrorApi(respuesta)}`);
  }
  return new Map((await respuesta.json()).map(({ id, nombre }) => [nombre, id]));
}

async function crearProducto(producto, categorias) {
  const { nombre, descripcion, precio, sku, inventario } = producto;
  const categoriaId = categorias.get(producto.categoria);
  if (!categoriaId) throw new Error(`Falta crear la categoría «${producto.categoria}» en el panel.`);
  const token = await obtenerTokenCsrf();

  return pedir("/api/panel/productos", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      RequestVerificationToken: token,
    },
    body: JSON.stringify({ nombre, descripcion, precio, sku, inventario, categoriaId }),
  });
}

async function subirImagen(id, version, archivoImagen) {
  const contenido = await readFile(path.join(carpetaImagenes, archivoImagen));
  const token = await obtenerTokenCsrf();

  return pedir(`/api/panel/productos/${id}/imagenes?version=${encodeURIComponent(version)}`, {
    method: "POST",
    headers: {
      "Content-Type": "image/webp",
      RequestVerificationToken: token,
    },
    body: contenido,
  });
}

async function ejecutar() {
  const productos = JSON.parse(await readFile(rutaProductos, "utf8"));
  await iniciarSesion();
  const categorias = await leerCategorias();

  let creados = 0;
  let existentes = 0;

  for (const producto of productos) {
    const respuestaProducto = await crearProducto(producto, categorias);

    if (respuestaProducto.status === 409) {
      console.log(`Ya existía: ${producto.sku} (${producto.nombre}), se omite.`);
      existentes += 1;
      continue;
    }

    if (respuestaProducto.status !== 201) {
      const detalle = await leerErrorApi(respuestaProducto);
      console.error(`Error al crear ${producto.sku} (${producto.nombre}): ${detalle}`);
      process.exit(1);
    }

    const creado = await respuestaProducto.json();

    if (producto.imagen) {
      const respuestaImagen = await subirImagen(creado.id, creado.version, producto.imagen);
      if (!respuestaImagen.ok) {
        const detalle = await leerErrorApi(respuestaImagen);
        console.error(
          `Error al subir la imagen de ${producto.sku} (${producto.nombre}): ${detalle}`,
        );
        process.exit(1);
      }
    }

    console.log(`Creado: ${producto.sku} (${producto.nombre})`);
    creados += 1;
  }

  console.log(`Resumen: ${creados} creados, ${existentes} ya existían.`);
}

ejecutar().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
