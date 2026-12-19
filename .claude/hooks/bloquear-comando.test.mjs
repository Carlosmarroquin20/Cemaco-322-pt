// Ejecutar con: node --test ".claude/hooks/*.test.mjs"
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { test } from "node:test";

const hook = path.join(import.meta.dirname, "bloquear-comando.mjs");
const ejecutar = (input) => spawnSync(process.execPath, [hook], { input }).status;
const bloquear = (command) => ejecutar(JSON.stringify({ tool_input: { command } }));

const bloqueados = [
  "git push --force",
  "git push origin main -f",
  "git push --force-with-lease origin main",
  "git push origin +main",
  'git commit -m "feat: algo\n\nCo-Authored-By: Alguien <a@b.c>"',
  "cat .env",
  "Get-Content .\\.env",
  "cat ./.env.local",
  "cat .env*",
  "cp .env.example .env",
  "docker compose config",
];

const permitidos = [
  "git push origin fase-0/base",
  "git push --follow-tags",
  'git commit -m "feat(productos): valida que el SKU sea único"',
  "cat .env.example",
  'node -e "console.log(process.env.PATH)"',
  "docker compose config --quiet",
  "docker compose up --build",
];

for (const comando of bloqueados) {
  test(`bloquea: ${comando}`, () => assert.equal(bloquear(comando), 2));
}

for (const comando of permitidos) {
  test(`permite: ${comando}`, () => assert.equal(bloquear(comando), 0));
}

test("falla si no entiende la entrada, para que onFailure bloquee", () => {
  assert.notEqual(ejecutar("esto no es JSON"), 0);
});
