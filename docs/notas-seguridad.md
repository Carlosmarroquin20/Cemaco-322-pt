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
- Las rutas del panel exigen además su propia cookie y uno de sus dos roles, aunque cambie la regla general.
- Cinco fallos bloquean la cuenta cinco minutos, aunque los intentos lleguen a la vez.
- El rechazo tiene el mismo mensaje y tarda lo mismo si el correo no existe, la contraseña es
  incorrecta o la cuenta está bloqueada.
- Las cookies son `HttpOnly`, `Secure`, `SameSite=Strict` y llevan el prefijo `__Host-`.
- Lo que modifica datos exige un token CSRF, también entrar y salir.
- Salir invalida la sesión en el servidor: una copia de la cookie deja de servir.

### Cuentas de clientes
- Están en otra tabla y con otra cookie, `__Host-cliente`. Ninguna de las dos sesiones sirve en el lugar de la otra,
  ni cambiándole el nombre a la cookie.
- Crear una cuenta no revela si ese correo es del personal, y fallar en la tienda no bloquea a nadie del panel.
- Contraseñas, bloqueo, rechazo, CSRF y cierre de sesión funcionan igual que en el panel, con el mismo código.
- Cada visitante tiene 10 intentos por minuto y 60 por hora para entrar o crear cuentas.
- Los datos de la cuenta se buscan con el id de la sesión, nunca con uno que venga en la petición.

### Tarjeta demo
- El número se guarda con AES-256-GCM, atado a su dueño. La base sola no basta para leerlo: la llave está en una
  variable de entorno.
- El CVV no se guarda. Se calcula con otra llave cuando hace falta.
- Los datos completos exigen la contraseña, y los fallos cuentan para el bloqueo. La respuesta lleva `no-store` y la
  pantalla los oculta a los 30 segundos.
- Los números empiezan con 9322, que ninguna red de pago real usa.
- El número y el CVV no se escriben en los registros.

### Pago y pedidos
- Solo sirve la tarjeta del dueño de la sesión. Cualquier otra se rechaza sin guardarse ni escribirse en los
  registros, y sin decir qué dato falló. La comparación tarda siempre lo mismo.
- El total, el envío y los precios los calcula la API. Cambiarlos en el navegador solo hace que rechace el pago.
- Repetir un pago devuelve el mismo pedido. Lo aseguran un bloqueo en la base y un índice único.
- Cobro, pedido e inventario van en una transacción. La base rechaza además un saldo o un inventario negativo.
- Cada visitante tiene 10 intentos de pago por minuto y 60 por hora.
- El pedido de otro cliente responde 404, igual que uno que no existe.
- Solo el Administrador cancela: un Colaborador recibe 403 aunque llame a la API directamente.
- La API rechaza saltarse un estado y cancelar un pedido que ya salió de la tienda.
- Cancelar dos veces al mismo tiempo devuelve el dinero una sola vez. Lo aseguran un bloqueo y una llave en la base.
- Cada cambio guarda quién lo hizo y cuándo. El cliente ve la fecha, pero no el correo del empleado.
- El formulario no se autocompleta con tarjetas y pide no escribir una real.
- Después de entrar solo se puede volver a la cuenta, al pago o al reclamo. Una dirección escrita en el enlace se ignora.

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

### Usuarios del panel
Las razones están en el [ADR 0017](adr/0017-usuarios-del-panel.md).

- Solo el Administrador ve, crea y suspende cuentas; un Colaborador recibe 403.
- Desde el panel solo se crean Colaboradores. Si alguien envía otro rol a la API, se ignora.
- Suspender cierra al instante las sesiones abiertas. Al intentar entrar, el mensaje es el mismo que si la cuenta no
  existiera, y fallar la contraseña no acorta la suspensión.
- Un Administrador no se puede suspender desde el panel, ni a sí mismo.
- Cambiar la contraseña exige la actual, aunque haya sesión. Los fallos cuentan para el bloqueo y las sesiones en otros
  equipos se cierran.

### Historial de cambios
- Cada cambio de un producto, una categoría o un usuario guarda quién lo hizo, cuándo y qué cambió, en la misma transacción.
- El usuario de la API puede agregar y leer registros, pero la base no le permite cambiarlos ni borrarlos.
- Solo lo ve el Administrador; un Colaborador recibe 403.

### Reclamos
- El pedido se busca siempre con el cliente de la sesión. Reclamar sobre el de otro responde igual que si no existiera.
- La base impide que un pedido tenga dos reclamos sin cerrar. Eso también frena a quien quiera llenar el sistema: no
  puede abrir más que uno por cada compra pagada.
- El cliente no ve qué persona lo atendió.
- Los textos aceptan hasta 1000 caracteres, sin caracteres de control, y se muestran siempre como texto.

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

### Asistente
- **Llave y llamadas**
  - Solo el backend llama a Gemini.
  - La llave va en el archivo de variables, no llega al navegador y no se escribe en los registros.
- **Herramientas**
  - El modelo solo tiene herramientas de lectura.
  - Aunque alguien lo convenza, no tiene cómo cambiar un precio, el inventario o un pedido, ni cómo entrar al
    panel.
  - Puede preparar el texto de un reclamo, pero no enviarlo. El cliente elige el pedido, lo revisa y lo envía.
  - Sus argumentos se validan con formato exacto y límites, como cualquier entrada de afuera.
- **Precios:** los precios y totales de las tarjetas salen de la base, no del texto del modelo.
- **Inyección de instrucciones**
  - Las instrucciones piden tratar como datos lo que devuelven las herramientas, incluidas las descripciones.
  - El nombre del producto que se está viendo va en JSON.
  - Se rechazan los caracteres que no se ven pero el modelo lee: de control, de etiqueta Unicode, de ancho cero y los
    que cambian la dirección del texto. También se quitan de la respuesta, porque vuelve en el mensaje siguiente.
  - Los mensajes deben alternar entre cliente y asistente. Es un control de forma: quien llame a la API directamente
    todavía puede inventar lo que dijo el asistente.
  - La defensa principal es otra: lo peor que logra un ataque es una respuesta rara, porque el modelo solo lee lo
    que ya es público. Los textos de envíos, garantía, devoluciones y tiendas también lo son.
- **Respuesta:** se muestra como texto plano. React no interpreta HTML ni Markdown. Los enlaces de las
  tarjetas y la página que abre el asistente se arman con el id de un producto publicado, nunca con una dirección
  escrita por el modelo.
- **ReDoS**
  - El texto del chat no pasa por expresiones regulares.
  - El largo se revisa antes que nada: cuerpo de hasta 64 KB, 12 mensajes, 500 caracteres por mensaje del
    cliente y 6000 en toda la conversación.
  - La única expresión regular nueva lee la ruta del producto en el frontend. Es fija y no tiene repeticiones
    anidadas.
- **Gasto**
  - Cada visitante puede enviar 20 mensajes por minuto y 200 por hora. Si se pasa, recibe 429.
  - Consultar si el asistente está disponible lee la base, así que también tiene límite: 60 por minuto y 300 por hora.
  - Se atienden 8 consultas al modelo a la vez. Si no hay lugar en 10 segundos, la API responde 503 y pide reintentar.
  - Cada mensaje permite hasta 4 llamadas al modelo, 5 herramientas por turno y 2048 tokens de salida.
  - El tope es de US$1 al día. Al llegar, la API responde 503 y la tienda sigue.
- **Dirección del visitante:** no se puede falsificar. El frontend reemplaza `X-Forwarded-For` por la dirección
  de la conexión, y una prueba lo comprueba. En despliegue detrás de Cloudflare Tunnel y Workers VPC
  (`compose.produccion.yaml`), `CONFIAR_CABECERA_IP=x-visitante-ip` toma la dirección que el Worker copia
  desde `CF-Connecting-IP`; sigue siendo segura porque el frontend no expone ningún puerto público.
- **Datos:** no se guardan conversaciones ni se registran mensajes. La base solo guarda cuánto se gastó cada día.
- **Fallas:** si el proveedor falla, la API responde 503 sin detalles. El registro anota solo el tipo de error.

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
- El despliegue automático (`despliegue.yml`) corre solo cuando `Calidad` pasa en `main`, sin acciones de terceros,
  con `permissions: {}`, huella del servidor fijada (`StrictHostKeyChecking=yes`) y una llave SSH restringida en
  `authorized_keys` a ejecutar únicamente `/usr/local/bin/desplegar-cemaco` (sin shell ni reenvío de puertos).

## Riesgos conocidos

| Riesgo | Situación |
|---|---|
| El usuario de migraciones es administrador de PostgreSQL | La imagen oficial lo crea así. Solo lo usa el contenedor de migraciones, que termina antes de que arranque la API. En producción conviene un usuario dueño únicamente de esta base. |
| La imagen oficial de PostgreSQL tiene vulnerabilidades conocidas en `gosu` y `busybox` | No es nuestra y la CI no la revisa. `gosu` no se ejecuta, porque el contenedor ya arranca sin root, y la base no tiene salida a internet. Se corrige al actualizar la imagen. |
| El usuario de la API puede modificar la tabla que registra las migraciones | Recibe permisos sobre todas las tablas, salvo cambiar o borrar el historial. Podría confundir una migración futura, pero no cambiar tablas. |
| En la tienda publicada, los límites por visitante dependen del Worker de Cloudflare | El frontend confía en la dirección que el Worker escribe en `x-visitante-ip`. Si dejara de enviarla, todas las visitas compartirían los límites del asistente, las cuentas y el pago; si no reemplazara la que manda el visitante, se podría falsificar. El código del Worker no está en este repositorio, así que ninguna prueba lo comprueba. El bloqueo del login sigue siendo por cuenta. |
| Quien conozca el correo de un usuario puede mantener bloqueada su cuenta | Es el costo de bloquear por cuenta. No afecta a las sesiones ya abiertas y el bloqueo dura cinco minutos. |
| Un ataque masivo al login puede demorar la entrada al panel | Los intentos se atienden de uno en uno. A cambio, la tienda sigue funcionando. En producción conviene un límite de peticiones antes de llegar a la API. |
| Las llaves que firman las cookies están sin cifrar en la base | Quien lea la base podría fabricar una sesión. En producción se cifran con un certificado o con el gestor de llaves de la plataforma. |
| Una imagen que aproveche una falla de SkiaSharp podría ejecutar código en la API | Es código nativo. Solo puede subir archivos quien tiene cuenta, el contenedor no tiene root ni puede modificar sus archivos, y Trivy avisa si se publica una vulnerabilidad. |
| Puede quedar un archivo sin producto | Solo si la API se apaga, o se corta la petición, justo entre el cambio del archivo y el de la base. Ocupa espacio, pero nadie puede verlo. |
| Las búsquedas recientes y el carrito quedan en el navegador | En una computadora compartida, la siguiente persona los puede ver. Las búsquedas se borran con un botón y el carrito, quitando cada producto. |
| El carrito acepta más unidades de las que hay | La tienda no revela el inventario exacto. Se comprueba al pagar. |
| Solo el asistente, las cuentas y el pago tienen límite por visitante | En el resto de la tienda, alguien podría recargar la tienda o buscar miles de veces para volverla lenta. Cada búsqueda lee todo el catálogo. En producción lo frena la plataforma, antes de llegar a la aplicación. |
| Crear una cuenta revela si un correo ya es cliente | Evitarlo exige confirmar por correo, y el sistema no los envía. El límite por visitante frena a quien pruebe una lista. |
| Nadie comprueba que el correo sea de quien lo escribe | Alguien puede crear una cuenta con un correo ajeno. No recibe ni ve nada de esa persona, pero le impide usar ese correo. Tampoco se puede recuperar una contraseña. |
| Quien tenga la llave de las tarjetas y la base puede leer los números | Son tarjetas de prueba. En producción la llave estaría en el gestor de secretos y no se cobraría con tarjetas propias. |
| Un cliente puede escribir datos personales en un reclamo | El formulario pide no escribir contraseñas ni datos de la tarjeta, pero no lo puede impedir. Lo lee cualquier persona con cuenta en el panel. |
| Los pedidos guardan nombre, teléfono y dirección sin cifrar | Hacen falta para entregarlos. Los ven su dueño y cualquier persona con cuenta en el panel. En producción habría que definir cuánto tiempo se conservan. |
| Al pagar se puede averiguar cuántas unidades quedan, probando cantidades | Es difícil de evitar en cualquier tienda. Solo se puede hasta 10 unidades y con el límite de intentos. |
| El asistente puede responder algo equivocado o fuera de lugar | Alguien puede lograrlo con instrucciones ingeniosas. Además, el modelo podría escribir un precio aunque se le pide que no lo haga. No puede actuar: las tarjetas y el carrito llevan el precio real, y el chat lo advierte. |
| Los mensajes del chat se envían a Google | Con una llave gratuita, Google puede usarlos para mejorar sus productos. El chat pide no escribir datos personales. Con una llave de pago no se usan para eso. |
| El tope diario se puede pasar por centavos | Se revisa antes de cada respuesta. Las que se atienden al mismo tiempo, ocho como máximo, pueden pasarlo un poco. |
| Pocos visitantes pueden ocupar los 8 lugares del asistente | Los demás verían que hay mucha demanda y tendrían que reintentar. El límite por visitante lo acorta y el resto de la tienda no se afecta. |
| Los límites por visitante viven en la memoria de la API | Se reinician al reiniciarla y no se comparten si hubiera varias copias. El tope diario sí está en la base. |
| La API sale a internet para llamar a Gemini | Está en la red `web`, que tiene salida. La base sigue en una red sin salida. |
| El historial de cambios no detecta lo que se haga directo en la base | Solo registra lo que pasa por el panel. Quien tenga el usuario de migraciones puede cambiarlo todo, también el historial. |
| Quien controle la API podría agregar registros falsos al historial | No puede cambiar ni borrar los que ya están. |
| El Administrador conoce la contraseña inicial de cada Colaborador | Podría entrar en su nombre hasta que la cambie. La pantalla pide cambiarla, pero no obliga. En producción se invita por correo para que cada quien elija la suya. |
| Los bloqueos no generan ningún aviso | Se ven en la base, pero nadie se entera de un ataque en curso. En producción conviene una alerta. |
| Las claves llegan a los contenedores como variables de entorno | Quien controle Docker puede leerlas. En producción se usará el gestor de secretos de la plataforma. |
| La API y la base se comunican sin TLS | Ocurre dentro de una red privada de Docker. En la nube la conexión debe exigir TLS. |

Los hooks de `.claude/` evitan descuidos al trabajar con Claude Code. No son una barrera de seguridad:
no reemplazan la CI.
