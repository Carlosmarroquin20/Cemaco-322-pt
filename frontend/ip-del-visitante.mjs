import { subscribe } from "node:diagnostics_channel";

// Next.js no le dice a la API quién hizo la petición y reenvía la cabecera tal como llega. Aquí se
// reemplaza por la dirección real, antes de que Next.js la lea, para que nadie pueda falsificarla.
subscribe("http.server.request.start", ({ request }) => {
  request.headers["x-forwarded-for"] = request.socket.remoteAddress;
});
