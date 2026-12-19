import type { NextConfig } from "next";

const config: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  // Evita que "next dev" genere AGENTS.md: las reglas del proyecto están en CLAUDE.md.
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default config;
