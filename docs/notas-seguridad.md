# Notas de seguridad

Medidas que ya están en el código y riesgos conocidos. El resumen está en [SECURITY.md](../SECURITY.md).

## Medidas aplicadas

### Secretos y configuración
- Las claves salen de `.env`, que Git ignora. `.env.example` solo tiene los nombres.
- El comando de los productos de ejemplo recibe la cuenta por variables de entorno y nunca la muestra.
- Si falta una clave, Docker Compose se detiene y dice cuál. La API hace lo mismo con su conexión.
- gitleaks revisa todo el historial en cada push.

### Cuentas y contraseñas
- No hay usuarios ni claves por defecto: las cuentas iniciales salen de `.env`, y sin un Administrador
  válido el sistema no arranca.
- Solo el contenedor de migraciones recibe esas contraseñas, y termina al crearlas.
- Se guardan con PBKDF2-HMAC-SHA512, sal propia y 220 000 repeticiones, como recomienda OWASP.
- La longitud va de 12 a 128 caracteres.

### Sesión del panel
Las razones están en el [ADR 0004](adr/0004-sesion-del-panel.md).

- Todo endpoint exige sesión, salvo los marcados como públicos. Una prueba fija cuáles son.
- Cinco fallos bloquean la cuenta cinco minutos, aunque los intentos lleguen a la vez.
- El rechazo tiene el mismo mensaje y tarda lo mismo si el correo no existe, la contraseña es
  incorrecta o la cuenta está bloqueada.
- Las cookies son `HttpOnly`, `Secure`, `SameSite=Strict` y llevan el prefijo `__Host-`.
- Lo que modifica datos exige un token CSRF, también entrar y salir.
- Salir invalida la sesión en el servidor: una copia de la cookie deja de servir.

### Productos del panel
- Solo el Administrador elimina. El Colaborador recibe 403 aunque llame a la API directamente.
- Cada campo se valida dos veces: en la API y en el propio producto. PostgreSQL rechaza además un
  precio de cero, un inventario negativo y un SKU repetido.
- El formulario repite esos límites solo para avisar mientras se escribe. Quien llame a la API sin pasar por
  él recibe los mismos rechazos, con el nombre del campo.
- Si dos personas editan el mismo producto o sus imágenes, la segunda recibe un aviso y no borra el cambio
  de la otra.
- Eliminar conserva el registro en la base.
- La búsqueda va como parámetro, y `%` o `_` se buscan como texto. Acepta hasta 150 caracteres.

### Categorías
- Solo el Administrador las elimina, y la base impide borrar una que tenga productos aunque dos peticiones
  lleguen a la vez.
- Los nombres repetidos los rechaza la base, sin distinguir mayúsculas ni tildes.
- Su lista es pública, pero solo lleva el id y el nombre. Incluye las que no tienen productos publicados.

### Tienda
- Sin sesión solo se ve el nombre, el precio y la imagen principal de los productos publicados. No salen
  el SKU, la versión ni el inventario.
- La búsqueda acepta hasta 100 caracteres y compara diez palabras como máximo, para que un texto enorme no la vuelva
  lenta. Solo mira productos publicados y no busca por SKU.
- Las últimas cinco búsquedas se quedan en el navegador de cada persona y se pueden borrar. Lo guardado se revisa al
  leerlo y se muestra como texto. No es un dato de sesión: esos siguen en cookies `HttpOnly`.
- El carrito se guarda en el navegador sin precios. La API los da al abrirlo, así que cambiar lo guardado no sirve
  para pagar menos. Acepta hasta 10 unidades de cada producto y 50 productos, y de lo que ya no se vende solo
  devuelve el id.
- La regla de publicación se aplica dentro de la consulta: los productos ocultos no salen de la base.
- La página se arma sin enviar cookies a la API: es la misma para todos, con o sin sesión del panel.
- Lo que carga la tienda sale del mismo dominio: imágenes, letra y scripts. Los enlaces a cemaco.com solo se
  abren si la persona los elige.
- Si alguien del personal pide algo a la API de la tienda, la respuesta que renueva su cookie no se puede
  guardar en cachés compartidas.

### Imágenes
Los pasos y sus razones están en el [ADR 0005](adr/0005-imagenes-de-productos.md).

- Nunca se guarda el archivo recibido, sino una imagen nueva. Se pierde cualquier código escondido y la
  ubicación de la foto.
- Solo JPG, PNG y WebP, según el contenido y no según el nombre. SVG se rechaza.
- El peso y las dimensiones se revisan antes de abrir el archivo.
- El código nativo procesa una imagen a la vez, en un contenedor con tope de memoria y de procesos. La
  CI sube una imagen al sistema completo para comprobar que funciona.
- Sin sesión solo se entregan las de productos publicados, y lo mismo vale para sus miniaturas. Las demás
  responden igual que si no existieran, aunque se conozca la dirección.
- Si la base rechaza el cambio, el archivo se borra.

### Páginas
- Cada página del panel consulta la sesión en el servidor antes de mostrarse. Si no hay, lleva al login.
- Una política de seguridad de contenido (CSP) solo permite los scripts que llevan un código distinto
  en cada petición. Por eso ninguna página se genera al compilar.
- Ningún sitio puede mostrar estas páginas dentro de un marco (clickjacking).
- Lo que escribe una persona se muestra siempre como texto, nunca como HTML.
- Las páginas del panel no se guardan en cachés, para que no queden a la vista después de salir.
- La tienda se parece al sitio de Cemaco, así que el footer aclara que no es el oficial y cada página pide a
  los buscadores que no la muestren. Tampoco copia la suscripción por correo: no se pide un dato que no se usa.
- La contraseña no termina en la URL aunque el formulario se envíe antes de que cargue JavaScript.
- La CI comprueba en el sistema completo que la política se envía y que el panel lleva al login.

### API
- Los errores salen como ProblemDetails, sin trazas, SQL ni nombres internos.
- Rechaza cuerpos de más de 64 KB, para que nadie agote la memoria con peticiones enormes. Solo la subida
  de imágenes acepta más: 5 MB, y exige sesión.
- No se envían las cabeceras `Server` ni `X-Powered-By`.
- Toda respuesta lleva `X-Content-Type-Options: nosniff`.
- `/api/health/ready` es público, pero solo responde si el sistema está listo.

### Base de datos
- La API usa un usuario que lee y escribe datos, pero no crea, cambia ni borra tablas. La CI lo
  comprueba.
- La base no publica ningún puerto y su red no tiene salida a internet.
- El frontend no comparte red con la base, así que no puede alcanzarla.

### Docker
- Ningún contenedor corre como root, tiene privilegios del sistema ni puede modificar sus archivos.
- Solo el frontend publica un puerto, y únicamente en `127.0.0.1`.
- Las imágenes base están fijadas por digest. Al construir se instalan los parches de Alpine
  posteriores.
- La imagen del frontend no incluye npm ni yarn: no los necesita y tenían vulnerabilidades.
- `.dockerignore` excluye todo menos lo necesario.

### Dependencias y CI
- Versiones exactas con archivos de bloqueo en NuGet y npm.
- npm no ejecuta scripts de instalación de los paquetes.
- NuGet detiene la compilación si un paquete tiene una vulnerabilidad conocida.
- Trivy revisa dependencias, Dockerfiles y nuestras imágenes en cada push y cada semana. Una
  vulnerabilidad alta o crítica detiene la CI; en las imágenes, solo si ya tiene arreglo.
- La CI solo tiene permiso de lectura. Las acciones están fijadas por SHA.

## Riesgos conocidos

| Riesgo | Situación |
|---|---|
| El usuario de migraciones es administrador de PostgreSQL | La imagen oficial lo crea así. Solo lo usa el contenedor de migraciones, que termina antes de que arranque la API. En producción conviene un usuario dueño únicamente de esta base. |
| La imagen oficial de PostgreSQL tiene vulnerabilidades conocidas en `gosu` y `busybox` | No es nuestra y la CI no la revisa. `gosu` no se ejecuta, porque el contenedor ya arranca sin root, y la base no tiene salida a internet. Se corrige al actualizar la imagen. |
| El usuario de la API puede modificar la tabla que registra las migraciones | Recibe permisos sobre todas las tablas. Podría confundir una migración futura, pero no cambiar tablas. |
| El cliente puede falsificar `X-Forwarded-For` | Ver [ADR 0003](adr/0003-mismo-dominio-y-cookies.md). Por eso el bloqueo es por cuenta y no por IP. |
| Quien conozca el correo de un usuario puede mantener bloqueada su cuenta | Es el costo de bloquear por cuenta. No afecta a las sesiones ya abiertas y el bloqueo dura cinco minutos. |
| Un ataque masivo al login puede demorar la entrada al panel | Los intentos se atienden de uno en uno. A cambio, la tienda sigue funcionando. En producción conviene un límite de peticiones antes de llegar a la API. |
| Las llaves que firman las cookies están sin cifrar en la base | Quien lea la base podría fabricar una sesión. En producción se cifran con un certificado o con el gestor de llaves de la plataforma. |
| Una imagen que aproveche una falla de SkiaSharp podría ejecutar código en la API | Es código nativo. Solo puede subir archivos quien tiene cuenta, el contenedor no tiene root ni puede modificar sus archivos, y Trivy avisa si se publica una vulnerabilidad. |
| Puede quedar un archivo sin producto | Solo si la API se apaga, o se corta la petición, justo entre el cambio del archivo y el de la base. Ocupa espacio, pero nadie puede verlo. |
| Las búsquedas recientes y el carrito quedan en el navegador | En una computadora compartida, la siguiente persona los puede ver. Las búsquedas se borran con un botón y el carrito, quitando cada producto. |
| El carrito acepta más unidades de las que hay | La tienda no revela el inventario exacto. Se comprobará al pagar, en la fase 10. |
| No hay límite de peticiones por visitante | Alguien podría recargar la tienda o buscar miles de veces para volverla lenta. Cada búsqueda lee todo el catálogo. En producción lo frena la plataforma, antes de llegar a la aplicación. |
| No queda registro de quién cambió o eliminó algo | Se hará con el historial de cambios, en la fase 11. |
| Los bloqueos no generan ningún aviso | Se ven en la base, pero nadie se entera de un ataque en curso. En producción conviene una alerta. |
| Las claves llegan a los contenedores como variables de entorno | Quien controle Docker puede leerlas. En producción se usará el gestor de secretos de la plataforma. |
| La API y la base se comunican sin TLS | Ocurre dentro de una red privada de Docker. En la nube la conexión debe exigir TLS. |

Los hooks de `.claude/` evitan descuidos al trabajar con Claude Code. No son una barrera de seguridad:
no reemplazan la CI.
