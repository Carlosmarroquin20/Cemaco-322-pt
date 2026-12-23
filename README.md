# Cemaco 322 PT

Prueba técnica: tienda en línea con una vista pública de productos y un panel de administración con roles.

**Next.js 16** en el frontend, **C# con .NET 10** en el backend, **PostgreSQL** y **Docker**.

## Lo que se pidió

| Requisito | Cómo se cumple |
|---|---|
| Panel con login y sesión obligatoria | `/panel`. Sin sesión, lleva al login y la API responde 401 |
| Listar, crear, actualizar y eliminar productos | Panel, sección Productos |
| Administrador y Colaborador | El Colaborador crea y actualiza. Si intenta eliminar, la API responde 403 |
| Nombre, descripción, precio, SKU, inventario e imagen | Se validan en el formulario, en la API y en la base |
| Vista pública con inventario mayor a 5 | `/productos`. La regla se aplica en el backend: con 5 no aparece y con 6 sí |
| Header y footer de cemaco.com | En toda la tienda |
| Proyecto dockerizado | Un solo comando levanta todo |
| Reporte de ciberseguridad | [SECURITY.md](SECURITY.md) |

Para publicarse, un producto necesita además al menos una imagen.

## Cómo levantarlo

Solo necesitas Docker con Compose.

1. Copia `.env.example` con el nombre `.env` y completa los valores. El archivo explica cada uno y cómo generarlo.
   Ahí defines el primer Administrador y, si quieres, un Colaborador.
2. Levanta todo:

   ```
   docker compose up --build
   ```

3. Entra en <http://localhost:3000/panel> con la cuenta de Administrador y crea productos. La base empieza vacía.
4. Abre la tienda en <http://localhost:3000>.

`GEMINI_API_KEY` es opcional: sin ella, solo el asistente aparece como no disponible.

Para detenerlo, `docker compose down`. Con `--volumes` también se borran los datos, y hace falta si cambias las
claves de la base después de la primera vez.

### Productos de ejemplo (opcional)

Con el sistema levantado y Node 22 o superior, este comando crea 12 productos por la misma API del panel. En
PowerShell 7:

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

En la tienda se ven 10: uno tiene 5 unidades y otro no tiene imagen, para mostrar que esos casos no se publican. Las
fotos se generaron con IA.

## Pruebas

Requieren el SDK de .NET 10, Node 24 y Docker, porque el backend se prueba con un PostgreSQL real.

| Dónde | Comandos |
|---|---|
| `backend/` | `dotnet test` |
| `frontend/` | `npm ci` y `npm test` |

GitHub Actions las ejecuta en cada push, junto con el formato y las revisiones de seguridad.

## Arquitectura

```
Navegador ──► Next.js ──► /api/* ──► API .NET ──► PostgreSQL
```

El navegador solo habla con Next.js. Las reglas del negocio y los permisos viven en el backend.

| Carpeta | Contenido |
|---|---|
| `backend/` | API por capas y sus pruebas |
| `frontend/` | Tienda y panel |
| `docs/` | [Alcance](docs/alcance.md), decisiones y [notas de seguridad](docs/notas-seguridad.md) |
| `ejemplos/` | Productos de prueba |
| `compose.yaml` | Sistema completo. `compose.produccion.yaml` agrega lo del servidor publicado |
| `.github/` | Pruebas, revisiones de seguridad y despliegue |
| `.claude/` | Reglas y herramientas para trabajar con Claude Code |

## Extras

Se agregaron cuando lo obligatorio ya estaba terminado:

- **Tienda:** página de cada producto, categorías, buscador, carrito y asistente de compras.
- **Clientes:** cuentas, pago con una tarjeta de prueba, seguimiento de pedidos y reclamos.
- **Panel:** categorías, pedidos, reclamos, usuarios e historial de cambios.

## Decisiones

Cada una explica qué se eligió, por qué y qué alternativas había.

- **Base:** [.NET y un solo backend](docs/adr/0001-dotnet-y-un-solo-backend.md),
  [PostgreSQL](docs/adr/0002-postgresql.md),
  [un solo dominio y cookies](docs/adr/0003-mismo-dominio-y-cookies.md)
- **Lo pedido:** [sesión del panel](docs/adr/0004-sesion-del-panel.md),
  [imágenes](docs/adr/0005-imagenes-de-productos.md),
  [pantallas del panel](docs/adr/0006-pantallas-del-panel.md),
  [tienda](docs/adr/0007-tienda.md)
- **Extras de la tienda:** [categorías](docs/adr/0008-categorias.md),
  [buscador](docs/adr/0009-buscador.md),
  [carrito](docs/adr/0010-carrito.md),
  [asistente](docs/adr/0011-asistente.md)
- **Extras de clientes y panel:** [cuentas y tarjeta demo](docs/adr/0012-cuentas-y-tarjeta-demo.md),
  [pago](docs/adr/0013-pago.md),
  [pedidos](docs/adr/0014-seguimiento-de-pedidos.md),
  [historial](docs/adr/0015-historial-de-cambios.md),
  [reclamos](docs/adr/0016-reclamos.md),
  [usuarios](docs/adr/0017-usuarios-del-panel.md)
