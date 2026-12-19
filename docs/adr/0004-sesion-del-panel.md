# 0004. Sesión del panel con ASP.NET Core Identity

Estado: aceptada (diciembre de 2026)

## Contexto

Nadie debe ver el panel sin sesión, y cada rol tiene permisos distintos. Una sesión propia mal hecha
es una de las fallas más comunes y más graves, así que conviene escribir poco código aquí.

## Decisión

Las contraseñas, el bloqueo y la cookie los maneja **ASP.NET Core Identity**. Ajustes propios:

| Tema | Decisión | Motivo |
|---|---|---|
| Contraseñas | PBKDF2-HMAC-SHA512 con 220 000 repeticiones | Lo que recomienda OWASP. Identity trae 100 000. |
| Bloqueo | 5 fallos bloquean la cuenta 5 minutos | Frena a quien prueba contraseñas sin dejar fuera al dueño por mucho tiempo. |
| Intentos simultáneos | Se atienden de uno en uno | Si llegan juntos, todos pasarían antes de que se cuente el primer fallo. |
| Rechazo | Mismo mensaje y mismo tiempo en todos los casos | No revela si un correo existe ni si está bloqueado. |
| Duración | 8 horas fijas, o hasta cerrar el navegador | Una jornada. No se alarga con el uso. |
| Salir | Invalida todas las sesiones de la cuenta | Una cookie copiada deja de servir. |
| CSRF | Token de ASP.NET Core en todo lo que modifica datos | `SameSite=Strict` ayuda, pero no lo reemplaza. |
| Llaves que firman las cookies | En PostgreSQL | Los contenedores no guardan archivos. Sin esto, cada reinicio cerraría las sesiones. |
| Permisos | Todo exige sesión, salvo lo marcado como público | Si alguien olvida proteger un endpoint, queda cerrado y no abierto. |

Las cuentas iniciales las crea el contenedor de migraciones, para que la API nunca reciba la
contraseña del administrador.

## Alternativas

- **Escribir la sesión a mano:** más código propio en la parte más delicada.
- **JWT:** no se puede anular antes de que venza sin guardar una lista, y con un solo dominio no
  aporta nada frente a la cookie.
- **Tablas de roles de Identity:** sirven para roles que cambian. Aquí son dos y fijos, así que basta
  una columna.
- **Bloqueo por IP:** la API solo ve la dirección de Next.js, y la cabecera del cliente se puede
  falsificar.

## Consecuencias

- Cada petición con sesión hace dos consultas pequeñas a la base. A cambio, salir y cambiar un rol
  tienen efecto inmediato.
- Salir en un equipo cierra también la sesión en los demás.
- El turno de los intentos es por instancia de la API. Con varias instancias, el bloqueo seguiría
  funcionando, pero el conteo sería menos exacto.
- Antes de modificar algo, el frontend pide un token en `/api/panel/csrf` y lo envía en la cabecera
  `RequestVerificationToken`.
- Identity crea tres tablas que quedan vacías. Quitarlas exige más código que dejarlas.
