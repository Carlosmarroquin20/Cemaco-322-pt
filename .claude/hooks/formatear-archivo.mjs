// Corre después de editar un archivo y le da formato solo a ese archivo.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";

const { file_path: archivo } = JSON.parse(readFileSync(0, "utf8")).tool_input;
const [carpeta, ...resto] = path.relative(process.env.CLAUDE_PROJECT_DIR, archivo).split(path.sep);
const relativa = path.join(...resto);

const ejecutar = (programa, argumentos) =>
  execFileSync(programa, argumentos, {
    cwd: path.join(process.env.CLAUDE_PROJECT_DIR, carpeta),
    stdio: ["ignore", "ignore", "inherit"],
  });

if (carpeta === "backend" && archivo.endsWith(".cs")) {
  // Solo espacios: las reglas de estilo compilan la solución y harían lenta cada edición.
  ejecutar("dotnet", ["format", "whitespace", ".", "--folder", "--include", relativa]);
}

if (carpeta === "frontend") {
  const biome = path.join("node_modules", "@biomejs", "biome", "bin", "biome");
  const ignorarOtros = ["--files-ignore-unknown=true", "--no-errors-on-unmatched"];
  ejecutar(process.execPath, [biome, "format", "--write", ...ignorarOtros, relativa]);
}
