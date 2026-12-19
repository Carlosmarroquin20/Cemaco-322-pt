import type { NextConfig } from "next";

const apiUrl = process.env.API_URL ?? "http://localhost:5000";

const config: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  // Evita que "next dev" genere AGENTS.md: las reglas del proyecto están en CLAUDE.md.
  agentRules: false,
  experimental: { agentUpgrade: false },
  // Deja la misma dirección disponible en el código del servidor.
  env: { API_URL: apiUrl },
  headers: () => [
    {
      source: "/:path*",
      headers: [
        // Evita que el navegador interprete un archivo como algo distinto de lo que declara.
        { key: "X-Content-Type-Options", value: "nosniff" },
        // Se parece al sitio de Cemaco: en un buscador, alguien podría confundirlos.
        { key: "X-Robots-Tag", value: "noindex" },
      ],
    },
  ],
  // Para el navegador, la API vive en el mismo dominio: las cookies no necesitan CORS.
  // El destino se fija al compilar; cambiar API_URL exige construir de nuevo.
  rewrites: () => [{ source: "/api/:path*", destination: `${apiUrl}/api/:path*` }],
};

export default config;
