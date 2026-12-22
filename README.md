# Cemaco 322 PT

Prueba técnica: tienda en línea con una vista pública de productos y un panel de administración con
roles. El detalle está en [docs/alcance.md](docs/alcance.md).

**Estado:** fase 11 completa. Está todo lo obligatorio y estos extras: categorías que se administran en el
panel, página de cada producto con similares, filtro por categoría, SKU automático, buscador con sugerencias,
carrito sin cuenta, asistente de compras, cuentas de clientes con su tarjeta demo, pago, seguimiento de
pedidos, páginas de servicio, historial de cambios y reclamos. Las medidas de seguridad están en
[SECURITY.md](SECURITY.md). Faltan el despliegue y la revisión final. El MCP de solo lectura quedó en pausa.

## Cómo levantarlo

Solo necesitas Docker con Compose.

1. Copia `.env.example` con el nombre `.env` y completa los valores. El archivo explica cada uno. Ahí
   defines también el primer Administrador y, si quieres, un Colaborador. `TARJETAS_LLAVE` son 32 bytes al
   azar en base64; una forma de crearla es `openssl rand -base64 32`. Para el asistente, agrega
   `GEMINI_API_KEY` con una llave de Google AI Studio. Sin ella, la tienda funciona y el asistente aparece
   como no disponible.
2. Levanta todo:

   ```
   docker compose up --build
   ```

3. Entra en <http://localhost:3000/panel> con la cuenta de Administrador que definiste. La base empieza
   vacía: crea productos a mano o carga los de ejemplo, como se explica abajo.
4. Abre la tienda en <http://localhost:3000>. Un producto se publica si tiene más de 5 unidades y al menos una
   imagen.

Para detenerlo, `docker compose down`. Con `--volumes` también se borran los datos, y hace falta si
cambias las claves después de la primera vez.

### Productos de ejemplo

Con el sistema levantado, `ejemplos/cargar.mjs` crea 12 productos de cocina por la misma API del panel.
Necesita Node 22 o superior y la cuenta de Administrador. En PowerShell:

```
$env:PANEL_CORREO = Read-Host "Correo"
$env:PANEL_CONTRASENA = Read-Host "Contraseña" -MaskInput
node ejemplos/cargar.mjs
Remove-Item Env:PANEL_CONTRASENA
```

En Bash:

```
read -p "Correo: " PANEL_CORREO
read -sp "Contraseña: " PANEL_CONTRASENA
PANEL_CORREO="$PANEL_CORREO" PANEL_CONTRASENA="$PANEL_CONTRASENA" node ejemplos/cargar.mjs
```

En la tienda se ven 10. La tostadora tiene 5 unidades y los cubiertos no tienen imagen: están para mostrar
que esos casos no se publican. Se puede ejecutar otra vez sin duplicar nada. Las fotos se generaron con IA.

## Estructura

| Carpeta | Contenido |
|---|---|
| `backend/` | API en .NET 10, por capas, y sus pruebas |
| `frontend/` | Next.js 16 con TypeScript |
| `ejemplos/` | Doce productos de prueba y el comando que los carga |
| `SECURITY.md` | Resumen de seguridad |
| `docs/` | Alcance, decisiones (`adr/`) y notas de seguridad |
| `.github/` | Revisiones automáticas de calidad y seguridad |
| `.claude/` | Reglas y herramientas para trabajar con Claude Code |

```
Navegador ──► Next.js ──► /api/* ──► API .NET ──► PostgreSQL
```

El navegador solo habla con Next.js. El porqué está en el
[ADR 0003](docs/adr/0003-mismo-dominio-y-cookies.md), y cómo funciona la sesión, en el
[ADR 0004](docs/adr/0004-sesion-del-panel.md). Las imágenes tienen su propio control, explicado en el
[ADR 0005](docs/adr/0005-imagenes-de-productos.md). Las decisiones del panel están en el
[ADR 0006](docs/adr/0006-pantallas-del-panel.md), las de la tienda, en el
[ADR 0007](docs/adr/0007-tienda.md), las de las categorías, en el
[ADR 0008](docs/adr/0008-categorias.md), las del buscador, en el [ADR 0009](docs/adr/0009-buscador.md), y las del
carrito, en el [ADR 0010](docs/adr/0010-carrito.md). Las del asistente están en el
[ADR 0011](docs/adr/0011-asistente.md), las de las cuentas de clientes, en el
[ADR 0012](docs/adr/0012-cuentas-y-tarjeta-demo.md), las del pago, en el
[ADR 0013](docs/adr/0013-pago.md), las del seguimiento de pedidos, en el
[ADR 0014](docs/adr/0014-seguimiento-de-pedidos.md), las del historial de cambios, en el
[ADR 0015](docs/adr/0015-historial-de-cambios.md), y las de los reclamos, en el [ADR 0016](docs/adr/0016-reclamos.md).

## Pruebas

Requieren el SDK de .NET 10, Node 24 y Docker, porque el backend se prueba con un PostgreSQL real.

| Dónde | Comandos |
|---|---|
| `backend/` | `dotnet test` |
| `frontend/` | `npm ci` y `npm test` |
