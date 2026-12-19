// Corre antes de cada comando de Bash o PowerShell. Salir con 2 lo bloquea.
// Es una ayuda contra descuidos, no una barrera de seguridad: revisa el texto del
// comando, así que no detecta un script que haga lo mismo por dentro.
import { readFileSync } from "node:fs";

const reglas = [
  {
    patron: /\bgit\b[^\n;|&]*\spush\b[^\n;|&]*\s["']?(--force|-[a-z]*f|\+\w)/i,
    motivo: "push forzado: reescribe el historial del repositorio remoto.",
  },
  {
    patron: /\bgit\b[^\n;|&]*\scommit\b[\s\S]*co-authored-by/i,
    motivo: "los commits de este proyecto no llevan Co-Authored-By.",
  },
  {
    // Permite .env.example y process.env, pero no .env, .env.local ni .env*.
    patron: /(?<!\w)\.env(?!\.example\b)(?![\w-])/i,
    motivo: "el archivo .env contiene secretos. Usa .env.example.",
  },
  {
    patron: /\bdocker[\s-]compose\b[^\n;|&]*\sconfig\b(?![^\n;|&]*\s(-q|--quiet)\b)/i,
    motivo: "compose config imprime los secretos ya resueltos. Agrega --quiet.",
  },
];

// Si la entrada no se puede leer, el error termina el proceso y onFailure bloquea el comando.
const { command } = JSON.parse(readFileSync(0, "utf8")).tool_input;
const regla = reglas.find(({ patron }) => patron.test(command));

if (regla) {
  console.error(`Comando bloqueado: ${regla.motivo}`);
  process.exit(2);
}
