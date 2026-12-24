# Cemaco 322 PT: alcance

Prueba técnica: tienda en línea con vista pública y panel de administración.
Este documento dice **qué** se construye. El **por qué** de cada decisión va en `docs/adr/`.

- **(O)** Obligatorio: lo pide el enunciado.
- **(E)** Extra: solo se empieza cuando todo lo obligatorio está terminado y probado.

## 1. Requisitos del enunciado

### Vistas
- (O) Panel de administrador.
- (O) Vista pública con el listado de productos para el cliente.

### Panel
- (O) Listar, crear, actualizar y eliminar productos.
- (O) Login con autenticación basada en roles. Ninguna pantalla es accesible sin sesión activa.
- (O) Dos roles:

| Acción | Administrador | Colaborador |
|---|---|---|
| Ver productos | Sí | Sí |
| Crear | Sí | Sí |
| Actualizar | Sí | Sí |
| Eliminar | Sí | No (403 en el backend) |

### Producto
- (O) Nombre, descripción, precio, SKU, inventario e imagen.

### Vista pública
- (O) Header y footer del sitio actual de cemaco.com.
- (O) Solo se muestran productos con inventario **mayor a 5**. Un producto con 5 no se muestra.
- (O) Referencia de diseño: https://www.cemaco.com/c-guatemalanuestra/cocina-y-mesa

### Técnicos
- (O) Frontend en Next.js, backend en C# o Python, base de datos a conveniencia.
- (O) Proyecto dockerizado.
- (O) Se evalúa calidad, legibilidad y seguridad del código.
- (O) `SECURITY.md` breve con: autenticación, contraseñas y permisos por rol; validaciones de datos
  y de carga de imágenes; secretos y configuración; medidas en Docker y dependencias; riesgos
  identificados y mejoras para producción. Sin credenciales en el repositorio.

## 2. Stack

| Parte | Elección |
|---|---|
| Backend | .NET 10, ASP.NET Core, EF Core |
| Frontend | Next.js 16 con TypeScript estricto |
| Base de datos | PostgreSQL |
| Local | Docker Compose, un solo comando |
| Despliegue | Un servidor con el mismo Docker Compose. La tienda no abre puertos: las visitas entran por Cloudflare (Worker y túnel) |
| CI/CD | GitHub Actions |

Un solo backend, separado por capas. Sin microservicios ni colas: el tamaño del problema no los
justifica.

## 3. Reglas de negocio

### Productos
1. SKU único: se escribe o lo genera el sistema (E). Precio en quetzales, decimal y mayor que cero. Inventario entero y nunca negativo.
   Cada producto tiene una categoría (E). El personal las crea y renombra; solo el Administrador las elimina,
   y nunca si tienen productos.
2. La regla de inventario mayor a 5 se aplica en el backend: listado, búsqueda, detalle por URL,
   productos similares y asistente. La API pública no devuelve la cantidad exacta. El panel sí muestra los
   productos con 5 o menos, con un aviso de stock bajo.
3. Hasta 6 imágenes por producto: una principal y orden editable. Mínimo una para publicarse.
4. Las imágenes se validan por contenido real, no por extensión. JPG, PNG o WebP; sin SVG; tamaño
   y dimensiones limitados; nombre generado por el servidor; se vuelven a codificar al guardarse.
5. Eliminar es un borrado lógico: desaparece de la tienda y del panel, pero el registro se conserva
   para no dañar pedidos anteriores.

   El buscador de la tienda (E) perdona errores de escritura y entiende usos comunes, como "para cortar".

### Sesiones
6. Cookies `HttpOnly`, `Secure` y `SameSite`, con protección CSRF. Nada de tokens en `localStorage`.
7. Las sesiones del panel y las de clientes son independientes. Un cliente no puede entrar al panel.
8. Bloqueo temporal tras varios intentos fallidos. El mensaje no revela si el correo existe.
9. Los permisos se verifican siempre en el backend. Ocultar un botón es solo comodidad visual.
10. El primer administrador se crea con variables de entorno. No hay usuarios ni claves por defecto.
    Desde el panel, un Administrador crea y suspende Colaboradores (E).

### Compra (E)
11. El carrito funciona sin cuenta. Para continuar el pedido se pide sesión y el carrito se conserva.
    Hasta 10 unidades de cada producto; el precio se toma siempre del servidor.
12. Cuenta de cliente con correo y contraseña. Al crearla se emite una **Tarjeta Cemaco Demo** con
    número, vencimiento, CVV y saldo de prueba.
13. La tarjeta:
    - solo funciona con la cuenta de su dueño;
    - guarda el número cifrado y muestra solo los últimos 4 dígitos;
    - no guarda el CVV: se calcula con una llave secreta cuando hace falta;
    - muestra sus datos completos solo tras confirmar la contraseña, por 30 segundos.
14. El pago solo acepta tarjetas emitidas por la aplicación. Cualquier otro número se rechaza sin
    guardarse ni escribirse en los logs.
15. Entrega a domicilio o recoger en tienda.
16. El total lo calcula el backend. Pagar dos veces el mismo pedido no crea dos cobros.
17. Cobro, pedido y baja de inventario ocurren en una sola transacción. El inventario nunca queda
    negativo. Si un producto dejó de estar disponible, se avisa antes de cobrar.

### Pedidos (E)
18. Estados a domicilio: Recibido, Preparando, En camino, Entregado.
    Estados en tienda: Recibido, Preparando, Listo para recoger, Entregado.
19. No se pueden saltar estados. Ambos roles avanzan el estado; solo el Administrador cancela.
20. El cliente ve el avance por estaciones y se actualiza sin recargar la página.
21. Cada cambio guarda quién lo hizo y cuándo. Un cliente solo ve sus pedidos.

### Asistente (E)
22. Recomienda, compara, cotiza según presupuesto, sugiere alternativas, explica políticas y da
    ayuda básica con fallas. Conoce el producto que el cliente está viendo.
23. Propone agregar al carrito o abrir un reclamo; el cliente siempre confirma con un botón.
24. No puede cambiar precios, crear descuentos, modificar inventario, pagar ni ver el panel.
25. Precios, totales y disponibilidad salen del backend, nunca del texto del modelo.
26. Si no tiene un dato, lo dice. En fallas con gas o electricidad, remite a servicio técnico.
27. Límite de mensajes por usuario (20 por minuto y 200 por hora) y tope de gasto diario (US$1). Sin llave de API, la tienda funciona y el
    asistente aparece como no disponible.

## 4. Pantallas

**Tienda:** inicio (E), listado (O), detalle (E), búsqueda (E), carrito (E), cuenta (E), checkout (E),
mis pedidos (E), garantía, devoluciones, envíos y tiendas (E).

**Panel:** login (O), productos (O), formulario de producto (O), pedidos (E), historial de cambios (E),
reclamos (E).

## 5. Fases

| Fase | Contenido | Tipo |
|---|---|---|
| 0 | Base: estructura, Docker, reglas de trabajo, CI | O |
| 1 | Autenticación y roles del panel | O |
| 2 | API de productos e imágenes | O |
| 3 | Pantallas del panel | O |
| 4 | Vista pública: header, footer, inicio y listado | O |
| 5 | Primer despliegue | E |
| 6 | Categoría, detalle, similares y filtro | E |
| 7 | Buscador | E |
| 8 | Carrito sin cuenta | E |
| 9 | Asistente | E |
| 10 | Cuentas, pago, pedidos y páginas de servicio | E |
| 11 | Historial, reclamos y usuarios del panel | E |
| 12 | Revisión final y `SECURITY.md` | O |

El despliegue no bloqueaba a las demás fases y se hizo después de la 11. Cada cambio en `main` que pasa las
pruebas se publica solo. El asistente va después del carrito, porque propone agregar productos en él.

El MCP de solo lectura era parte de la fase 11 y quedó en pausa. No bloquea a la fase 12.

Al terminar la fase 4 se cumplen todas las funciones obligatorias. Durante el desarrollo, cada
medida de seguridad se anota en `docs/notas-seguridad.md`; de ahí sale `SECURITY.md`.

## 6. Convenciones

- **Código:** términos del negocio en español y términos técnicos en inglés: `ProductoService`,
  `CrearProductoAsync`, `IProductoRepository`, `Inventario`. Sin mezclar `Producto` y `Product`.
- **Interfaz, documentación y commits:** en español.
- **Comentarios:** pocos, y solo para explicar un porqué que el código no muestra.
- **Commits:** pequeños, un cambio lógico cada uno, con el formato
  `feat(productos): valida que el SKU sea único`.
- **Dependencias:** solo las que resuelven un problema real, con versión fija.
- **Estructura:** no se crean carpetas, tablas ni interfaces vacías para fases futuras.
