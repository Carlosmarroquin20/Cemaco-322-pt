# Cemaco 322 PT

Prueba técnica: tienda en línea con una vista pública de productos y un panel de administración con
roles. El detalle está en [docs/alcance.md](docs/alcance.md).

**Estado:** fase 3, panel de administración completo. La tienda llega en la fase 4; por ahora la página de
inicio solo dice si la API responde.

## Cómo levantarlo

Solo necesitas Docker con Compose.

1. Copia `.env.example` con el nombre `.env` y completa los valores. El archivo explica cada uno. Ahí
   defines también el primer Administrador y, si quieres, un Colaborador.
2. Levanta todo:

   ```
   docker compose up --build
   ```

3. Abre <http://localhost:3000>. Debe decir `API: disponible`.
4. Entra en <http://localhost:3000/panel> con la cuenta de Administrador que definiste. La base empieza
   vacía: crea un producto y agrégale una imagen.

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
[ADR 0003](docs/adr/0003-mismo-dominio-y-cookies.md), y cómo funciona la sesión, en el
[ADR 0004](docs/adr/0004-sesion-del-panel.md). Las imágenes tienen su propio control, explicado en el
[ADR 0005](docs/adr/0005-imagenes-de-productos.md), y las decisiones del panel están en el
[ADR 0006](docs/adr/0006-pantallas-del-panel.md).

## Pruebas

Requieren el SDK de .NET 10, Node 24 y Docker, porque el backend se prueba con un PostgreSQL real.

| Dónde | Comandos |
|---|---|
| `backend/` | `dotnet test` |
| `frontend/` | `npm ci` y `npm test` |
