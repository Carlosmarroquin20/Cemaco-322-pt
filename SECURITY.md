# Seguridad

Resumen de cómo se protege el proyecto. El detalle está en [docs/notas-seguridad.md](docs/notas-seguridad.md) y las
razones de cada decisión, en [docs/adr/](docs/adr/).

## 1. Autenticación, contraseñas y permisos por rol

- **Todo el panel exige sesión.** La API la revisa en cada petición. Una prueba fija la lista de rutas públicas: si
  alguien abre una por error, falla.
- **La sesión es una cookie** `HttpOnly`, `Secure` y `SameSite=Strict` que dura 8 horas. JavaScript no puede leerla y
  deja de servir al salir. Todo cambio exige además un token CSRF.
- **Las contraseñas** tienen de 12 a 128 caracteres y se guardan con PBKDF2-HMAC-SHA512, sal propia y 220 000
  repeticiones.
- **Cinco fallos bloquean la cuenta cinco minutos.** El mensaje es el mismo si el correo no existe, la contraseña
  falla o la cuenta está bloqueada.

| Acción | Administrador | Colaborador |
|---|---|---|
| Ver, crear y actualizar productos | Sí | Sí |
| Eliminar productos | Sí | No: la API responde 403 |
| Crear y suspender Colaboradores, ver el historial | Sí | No: la API responde 403 |

Los permisos se revisan en la API. Ocultar un botón es solo comodidad visual.

## 2. Validación de datos y de imágenes

- **La API valida cada campo,** aunque el formulario ya lo haga. La base rechaza además un precio de cero, un
  inventario negativo y un SKU repetido.
- **Las consultas usan parámetros,** nunca texto unido a mano. Los errores no muestran trazas ni SQL.
- **La tienda solo recibe productos con inventario mayor a 5,** sin la cantidad ni el SKU.
- **Las imágenes se reconocen por su contenido,** no por su nombre. Solo JPG, PNG y WebP, hasta 5 MB y 25
  megapíxeles. SVG se rechaza porque puede llevar código.
- **Nunca se guarda el archivo recibido:** se crea una imagen nueva con un nombre al azar. Así se pierde cualquier
  código escondido y la ubicación de la foto.
- **Una política de contenido (CSP)** solo permite los scripts de la propia página.

## 3. Secretos y configuración

- **No hay credenciales en el repositorio.** Las claves se leen de un archivo local que Git ignora; `.env.example`
  solo trae los nombres.
- **No hay usuarios ni claves por defecto.** Quien instala el sistema define el primer Administrador.
- **Si falta una clave obligatoria, el sistema no arranca** y dice cuál, sin mostrar su valor.
- **gitleaks revisa todo el historial** en cada push.

## 4. Docker y dependencias

- Ningún contenedor corre como root, tiene privilegios del sistema ni puede modificar sus archivos.
- Solo el frontend publica un puerto, y únicamente en el equipo donde corre. La base no tiene salida a internet.
- La API usa un usuario de base de datos que no puede crear, cambiar ni borrar tablas.
- Las imágenes están fijadas por digest, las acciones de GitHub por SHA y los paquetes por versión exacta.
- Trivy revisa dependencias e imágenes en cada push y cada semana. Una vulnerabilidad alta o crítica detiene la
  revisión; en las imágenes, solo si ya tiene arreglo.

## 5. Riesgos y mejoras para producción

| Riesgo | Mejora |
|---|---|
| Quien conozca un correo puede mantener bloqueada esa cuenta. | Un segundo factor y un límite de intentos por visitante en el login del panel. |
| Solo el asistente, las cuentas de clientes y el pago tienen límite de peticiones. | Limitar el resto en la plataforma, antes de llegar a la aplicación. |
| Las claves llegan como variables de entorno, y las llaves que firman las cookies están sin cifrar en la base. | Un gestor de secretos y de llaves. |
| El usuario de migraciones administra todo PostgreSQL. | Un usuario dueño solo de esta base. |
| Las imágenes se procesan con código nativo, donde una falla es más grave. | Ya está aislado y con tope de memoria. Se puede separar en su propio servicio. |
| El despliegue entra al servidor como root, aunque su llave solo puede ejecutar un comando. | Un usuario propio, sin privilegios de administrador. |
| Los bloqueos no avisan a nadie. | Enviar alertas. |

La lista completa está en las [notas de seguridad](docs/notas-seguridad.md#riesgos-conocidos).

## Funciones adicionales

- **Clientes:** su sesión no sirve en el panel, ni la del panel en la tienda. Cada uno solo ve sus propios pedidos.
- **Pago:** la tarjeta es de prueba y su número se guarda cifrado. La API calcula el total, no el navegador.
- **Asistente:** solo puede leer datos públicos. No puede cambiar precios, inventario ni pedidos, y tiene un tope de
  gasto diario.
- **Historial:** registra quién cambió cada producto. El usuario de la API no puede modificarlo ni borrarlo.
