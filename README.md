# Cemaco 322 PT

Prueba técnica: una tienda en línea con vista pública de productos y un panel de administración con roles.

- **Tienda:** <https://emanuel-cemaco-322-pt.pages.dev>
- **Panel:** <https://emanuel-cemaco-322-pt.pages.dev/panel>. Las cuentas de acceso se comparten por separado.

Hecho con **Next.js 16**, **C# con .NET 10**, **PostgreSQL** y **Docker**.

## Lo que se pidió

| Requisito | Cómo se cumple |
|---|---|
| Panel con login y sesión obligatoria | Sin sesión, el panel lleva al login y la API responde 401 |
| Listar, crear, actualizar y eliminar productos | Panel, sección Productos |
| Roles Administrador y Colaborador | El Colaborador crea y actualiza. Si intenta eliminar, la API responde 403 |
| Nombre, descripción, precio, SKU, inventario e imagen | Se validan en el formulario, en la API y en la base |
| Solo productos con inventario mayor a 5 | La regla está en el backend: con 5 no aparece y con 6 sí. También hace falta una imagen |
| Header y footer de cemaco.com | En toda la tienda |
| Proyecto dockerizado | Un solo comando levanta todo |
| Reporte de ciberseguridad | [SECURITY.md](SECURITY.md) |

| Tienda | Login del panel |
|---|---|
| ![Listado de productos de la tienda](docs/capturas/tienda.webp) | ![Inicio de sesión del panel](docs/capturas/panel-login.webp) |
| **Productos del panel** | **Formulario de producto** |
| ![Listado de productos del panel](docs/capturas/panel-productos.webp) | ![Formulario para editar un producto](docs/capturas/panel-formulario.webp) |

## Cómo levantarlo

Solo necesitas Docker con Compose.

1. Copia `.env.example` con el nombre `.env` y completa los valores. El archivo explica cada uno. Ahí defines el
   primer Administrador y, si quieres, un Colaborador.
2. Levanta todo:

   ```
   docker compose up --build
   ```

3. Abre la tienda en <http://localhost:3000> y el panel en <http://localhost:3000/panel>. La base empieza vacía.

Para detenerlo, `docker compose down`. Con `--volumes` también se borran los datos.

**Productos de ejemplo (opcional).** Con Node 22 o superior, este script crea 12 con la cuenta de Administrador. En la
tienda se ven 10, porque uno tiene 5 unidades y otro no tiene imagen. Las fotos se generaron con IA. En PowerShell 7:

```
$env:PANEL_CORREO = Read-Host "Correo"
$env:PANEL_CONTRASENA = Read-Host "Contraseña" -MaskInput
node ejemplos/cargar.mjs
Remove-Item Env:PANEL_CONTRASENA
```

En otra terminal, define las mismas dos variables y ejecuta el script.

## Arquitectura

![Diagrama: el navegador habla con Next.js, que reenvía /api a la API .NET; la API usa PostgreSQL y las imágenes](docs/capturas/arquitectura.webp)

El navegador solo habla con Next.js. Las reglas del negocio y los permisos viven en el backend. La base está en una red
sin salida a internet, y las migraciones corren antes que la API, con otro usuario. Gemini solo se usa en el asistente.

| Carpeta | Contenido |
|---|---|
| `backend/` | API por capas y sus pruebas |
| `frontend/` | Tienda y panel |
| `docs/` | [Alcance](docs/alcance.md), [decisiones](docs/adr/) y [notas de seguridad](docs/notas-seguridad.md) |

Cada decisión explica qué se eligió, por qué y qué alternativas había. Las principales:
[.NET y un solo backend](docs/adr/0001-dotnet-y-un-solo-backend.md),
[PostgreSQL](docs/adr/0002-postgresql.md),
[cookies y un solo dominio](docs/adr/0003-mismo-dominio-y-cookies.md),
[sesión del panel](docs/adr/0004-sesion-del-panel.md) e
[imágenes](docs/adr/0005-imagenes-de-productos.md).

## Pruebas

| Dónde | Comandos | Requiere |
|---|---|---|
| `backend/` | `dotnet test` | SDK de .NET 10 y Docker, porque usa un PostgreSQL real |
| `frontend/` | `npm ci` y `npm test` | Node 24 |

GitHub Actions las ejecuta en cada push, junto con el formato y las revisiones de seguridad. Cuando las pruebas pasan
en `main`, la tienda se publica sola.

## Extras

Se agregaron cuando lo obligatorio ya estaba terminado:

- **Tienda:** página de cada producto, categorías, buscador, carrito y asistente de compras con IA.
- **Clientes:** cuentas, pago con una tarjeta de prueba, seguimiento de pedidos y reclamos.
- **Panel:** categorías, pedidos, reclamos, usuarios e historial de cambios.

| Producto y asistente | Seguimiento del pedido |
|---|---|
| ![Página de un producto con el asistente abierto](docs/capturas/asistente.webp) | ![Avance de un pedido en camino](docs/capturas/pedido.webp) |

El asistente necesita `GEMINI_API_KEY`. Sin ella aparece como no disponible y el resto de la tienda funciona igual.
