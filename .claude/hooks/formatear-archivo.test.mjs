// Ejecutar con: node --test ".claude/hooks/*.test.mjs"
// Requiere el SDK de .NET y haber corrido npm ci en frontend/.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";

const hook = path.join(import.meta.dirname, "formatear-archivo.mjs");
const modulos = path.join(import.meta.dirname, "../../frontend/node_modules");
const csharp = "class Prueba\n{\n        int  x;\n}\n";
const typescript = "const  x=1";
let proyecto;

before(() => {
  proyecto = mkdtempSync(path.join(tmpdir(), "hooks-"));
  mkdirSync(path.join(proyecto, "backend"));
  mkdirSync(path.join(proyecto, "frontend"));
  symlinkSync(modulos, path.join(proyecto, "frontend", "node_modules"), "junction");
});

after(() => rmSync(proyecto, { recursive: true }));

const crear = (relativa, contenido) => {
  const archivo = path.join(proyecto, relativa);
  writeFileSync(archivo, contenido);
  return archivo;
};

const formatear = (archivo) => {
  const { status, stderr } = spawnSync(process.execPath, [hook], {
    input: JSON.stringify({ tool_input: { file_path: archivo } }),
    encoding: "utf8",
    env: { ...process.env, CLAUDE_PROJECT_DIR: proyecto },
  });
  assert.equal(status, 0, stderr);
  return readFileSync(archivo, "utf8");
};

test("da formato solo al archivo de C# editado", () => {
  const vecino = crear("backend/Vecino.cs", csharp);

  assert.match(formatear(crear("backend/Editado.cs", csharp)), /^ {4}int x;$/m);
  assert.equal(readFileSync(vecino, "utf8"), csharp);
});

test("da formato solo al archivo de TypeScript editado", () => {
  const vecino = crear("frontend/vecino.ts", typescript);

  assert.equal(formatear(crear("frontend/editado.ts", typescript)), "const x = 1;\n");
  assert.equal(readFileSync(vecino, "utf8"), typescript);
});

test("ignora los archivos del frontend que no sabe formatear", () => {
  assert.equal(formatear(crear("frontend/notas.txt", "a  b")), "a  b");
});

test("no toca archivos fuera de backend y frontend", () => {
  assert.equal(formatear(crear("suelto.ts", typescript)), typescript);
});
