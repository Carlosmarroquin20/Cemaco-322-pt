# Seguridad

Resumen de cómo se protege este proyecto. El detalle de cada medida está en
[docs/notas-seguridad.md](docs/notas-seguridad.md) y las razones, en [docs/adr/](docs/adr/).

## Autenticación, contraseñas y permisos

- **Todo exige sesión, salvo lo marcado como público.** Una prueba fija la lista de rutas públicas: si alguien
  agrega una por error, falla.
- **La sesión es una cookie** `HttpOnly`, `Secure` y `SameSite=Strict` que dura 8 horas. JavaScript no puede
  leerla. Al salir se invalida en el servidor, así que una copia deja de servir.
- **Todo cambio en el panel exige un token CSRF,** también entrar y salir.
- **Las contraseñas** se guardan con PBKDF2-HMAC-SHA512, sal propia y 220 000 repeticiones. Van de 12 a 128
  caracteres.
- **Cinco fallos bloquean la cuenta cinco minutos.** El mensaje es el mismo si el correo no existe, la contraseña
  falla o la cuenta está bloqueada.
- **No hay usuarios ni claves por defecto.** El primer Administrador lo define quien instala el sistema.

| Acción en productos y categorías | Administrador | Colaborador |
|---|---|---|
| Ver, crear y actualizar | Sí | Sí |
| Eliminar | Sí | No: la API responde 403 |

Los permisos se revisan en la API. Ocultar el botón es solo comodidad visual.

## Validación de datos e imágenes

- **La API valida cada campo** y la base rechaza además un precio de cero, un inventario negativo, y un SKU o una
  categoría repetidos. El formulario avisa antes, pero no es la protección.
- **Las consultas usan parámetros,** nunca texto unido a mano. Los errores no muestran trazas ni SQL.
- **La tienda no recibe el inventario, el SKU ni los productos sin publicar.**
- **Las imágenes se reconocen por su contenido,** no por su nombre. Solo JPG, PNG y WebP, hasta 5 MB y 25
  megapíxeles. SVG se rechaza porque puede llevar código.
- **Nunca se guarda el archivo recibido:** se crea una imagen nueva con un nombre al azar. Así se pierde cualquier
  código escondido y la ubicación de la foto.
- **Una política de contenido (CSP)** solo permite los scripts de la propia página, y ningún sitio puede mostrarla
  dentro de un marco.

## Secretos y configuración

- Las claves son variables de entorno que se leen de un archivo local que Git ignora. El repositorio solo trae un
  ejemplo con los nombres.
- Si falta una, el sistema no arranca y dice cuál, sin mostrar su valor.
- gitleaks revisa todo el historial en cada push.

## Docker y dependencias

- Ningún contenedor corre como root, tiene privilegios del sistema ni puede modificar sus archivos.
- Solo el frontend publica un puerto, y únicamente en el equipo donde corre. La base no tiene salida a internet.
- La API usa un usuario de base de datos que no puede crear, cambiar ni borrar tablas.
- Las imágenes están fijadas por digest, las acciones de GitHub por SHA y los paquetes por versión exacta.
- Trivy revisa dependencias e imágenes en cada push y cada semana. Una vulnerabilidad alta o crítica detiene la
  CI; en las imágenes, solo si ya tiene arreglo.

## Riesgos conocidos y mejoras para producción

| Riesgo | Mejora |
|---|---|
| No hay límite de peticiones por visitante. | Ponerlo delante de la aplicación, en la plataforma. |
| Quien conozca un correo puede mantener bloqueada esa cuenta. | Límite de peticiones y un segundo factor. |
| Las llaves que firman las cookies están sin cifrar en la base. | Cifrarlas con el gestor de llaves de la plataforma. |
| Las claves llegan como variables de entorno. | Usar un gestor de secretos. |
| El usuario de migraciones administra todo PostgreSQL. | Un usuario dueño solo de esta base. |
| Las imágenes se procesan con código nativo, donde una falla es más grave. | Ya está aislado y con tope de memoria. Se puede separar en su propio servicio. |
| Los bloqueos no avisan a nadie. | Enviar alertas. |
| No queda registro de quién cambió cada producto. | Agregar un historial de cambios. |

La lista completa está en las [notas de seguridad](docs/notas-seguridad.md#riesgos-conocidos).
