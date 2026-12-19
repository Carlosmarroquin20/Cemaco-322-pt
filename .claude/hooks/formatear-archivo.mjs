// Corre después de editar un archivo y le da formato solo a ese archivo.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";

const backend = path.join(process.env.CLAUDE_PROJECT_DIR, "backend");
const { file_path: archivo } = JSON.parse(readFileSync(0, "utf8")).tool_input;

const estaEn = (carpeta) => {
  const relativa = path.relative(carpeta, archivo);
  return !relativa.startsWith("..") && !path.isAbsolute(relativa);
};

if (estaEn(backend) && archivo.endsWith(".cs")) {
  // Solo espacios: las reglas de estilo compilan la solución y harían lenta cada edición.
  execFileSync(
    "dotnet",
    ["format", "whitespace", ".", "--folder", "--include", path.relative(backend, archivo)],
    { cwd: backend, stdio: ["ignore", "ignore", "inherit"] },
  );
}
