// Ejecutar con: node --test ".claude/hooks/*.test.mjs"
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";

const hook = path.join(import.meta.dirname, "formatear-archivo.mjs");
const sinFormato = "class Prueba\n{\n        int  x;\n}\n";
let proyecto;

before(() => {
  proyecto = mkdtempSync(path.join(tmpdir(), "hooks-"));
  mkdirSync(path.join(proyecto, "backend"));
});

after(() => rmSync(proyecto, { recursive: true }));

const crear = (relativa) => {
  const archivo = path.join(proyecto, relativa);
  writeFileSync(archivo, sinFormato);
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
  const vecino = crear("backend/Vecino.cs");

  assert.match(formatear(crear("backend/Editado.cs")), /^ {4}int x;$/m);
  assert.equal(readFileSync(vecino, "utf8"), sinFormato);
});

test("no toca archivos fuera de backend", () => {
  assert.equal(formatear(crear("Suelto.cs")), sinFormato);
});
