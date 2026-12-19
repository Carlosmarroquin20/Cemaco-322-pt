---
name: commits-cemaco
description: Prepara commits pequeños, en español y con un solo propósito para Cemaco 322 PT. Usar siempre que se vaya a hacer un commit en este repositorio, en lugar de cualquier skill personal de commits.
---

# Commits de Cemaco 322 PT

Formato: `tipo(alcance): verbo en presente`, sin punto final y con 72 caracteres como máximo.

- **Tipos:** `feat`, `fix`, `refactor`, `test`, `docs`, `build`, `ci`, `chore`.
- **Alcance:** el módulo afectado, por ejemplo `productos`, `api`, `frontend`, `compose`, `adr`.
- **Cuerpo:** solo si el motivo no se entiende con el cambio. Explica el porqué, no el qué.

## Reglas

1. Un solo propósito por commit. Si el mensaje necesita una "y", suelen ser dos commits.
2. Importa el propósito, no el número de líneas: una función grande puede ir completa en un commit.
   Lo que no se hace es subir varias partes del proyecto juntas.
3. El código y sus pruebas van en el mismo commit.
4. Cada commit compila y pasa las pruebas.
5. Sin emojis, sin `Co-Authored-By` y sin mencionar herramientas de IA.
6. Nunca `git add .`: agrega los archivos por nombre.

## Pasos

1. Revisa `git status` y `git diff`.
2. Muestra la lista de commits propuesta y espera la aprobación del usuario.
3. Para cada commit: agrega sus archivos, revisa `git diff --staged` y confirma.
4. Muestra `git log --oneline`. No hagas push si el usuario no lo pidió.

## Ejemplos

- Bien: `feat(productos): valida que el SKU sea único`
- Mal: `cambios varios`
- Mal: `feat: agrega login y corrige el listado`
