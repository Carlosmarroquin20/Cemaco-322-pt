# Cemaco 322 PT

Prueba técnica: tienda en línea con una vista pública de productos y un panel de administración con
roles. El detalle está en [docs/alcance.md](docs/alcance.md).

**Estado:** fase 0, la base del proyecto. Todavía no hay login ni productos.

## Cómo levantarlo

Solo necesitas Docker con Compose.

1. Copia `.env.example` con el nombre `.env` y completa los valores. El archivo explica cada uno. Ahí
   defines también el primer Administrador y, si quieres, un Colaborador.
2. Levanta todo:

   ```
   docker compose up --build
   ```

3. Abre <http://localhost:3000>. Debe decir `API: disponible`.

Para detenerlo, `docker compose down`. Con `--volumes` también se borran los datos, y hace falta si
cambias las claves después de la primera vez.

## Estructura

| Carpeta | Contenido |
|---|---|
| `backend/` | API en .NET 10, por capas, y sus pruebas |
| `frontend/` | Next.js 16 con TypeScript |
| `docs/` | Alcance, decisiones (`adr/`) y notas de seguridad |
| `.github/` | Revisiones automáticas de calidad y seguridad |
| `.claude/` | Reglas y herramientas para trabajar con Claude Code |

```
Navegador ──► Next.js ──► /api/* ──► API .NET ──► PostgreSQL
```

El navegador solo habla con Next.js. El porqué está en el
[ADR 0003](docs/adr/0003-mismo-dominio-y-cookies.md).

## Pruebas

Requieren el SDK de .NET 10, Node 24 y Docker, porque el backend se prueba con un PostgreSQL real.

| Dónde | Comandos |
|---|---|
| `backend/` | `dotnet test` |
| `frontend/` | `npm ci` y `npm test` |
