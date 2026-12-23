import { subscribe } from "node:diagnostics_channel";

// Next.js no le dice a la API quién hizo la petición y reenvía la cabecera tal como llega. Aquí se
// reemplaza por la dirección real, antes de que Next.js la lea, para que nadie pueda falsificarla.
// Detrás de un proxy confiable (como Cloudflare Tunnel), CONFIAR_CABECERA_IP indica qué cabecera
// trae la dirección real del visitante (por ejemplo, cf-connecting-ip).
subscribe("http.server.request.start", ({ request }) => {
  const cabecera = process.env.CONFIAR_CABECERA_IP?.trim().toLowerCase();
  const valor = cabecera ? request.headers[cabecera] : undefined;
  const delProxy = (Array.isArray(valor) ? valor[0] : valor)?.trim();

  request.headers["x-forwarded-for"] = delProxy || request.socket.remoteAddress;
});
