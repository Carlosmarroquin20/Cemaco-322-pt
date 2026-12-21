# 0012. Cuentas de clientes y Tarjeta Cemaco Demo

Estado: aceptada (diciembre de 2026)

## Contexto

Para pagar, el cliente necesita una cuenta. Al crearla recibe una tarjeta con saldo de prueba, la única que
aceptará el pago. Su sesión no debe servir en el panel. Los puntos 6 a 13 de `docs/alcance.md` lo describen.

## Decisión

**Cuentas**

- **Los clientes tienen su propia tabla y su propia cookie, `__Host-cliente`.** Usan ASP.NET Core Identity, igual
  que el personal: mismo cifrado de contraseñas, bloqueo, duración y cierre de sesión. Las dos sesiones pueden
  estar abiertas en el mismo navegador sin afectarse.
- **Comprobar una contraseña es el mismo código para los dos** (`Ingreso`), pero cada tipo de cuenta espera su
  propio turno. Un ataque a la tienda no demora la entrada al panel.
- **La contraseña lleva de 12 a 128 caracteres, sin exigir símbolos.** Exigirlos lleva a claves fáciles de adivinar,
  como "Clave123!".
- **Entrar y crear cuentas tienen un límite por visitante:** 10 intentos por minuto y 60 por hora, entre los dos.
- **El header pregunta por la sesión desde el navegador.** Así las páginas de la tienda siguen siendo iguales para
  todos.

**Tarjeta**

- **Se guarda junto con la cuenta.** No puede quedar una cuenta sin tarjeta. La llave de la tabla es el cliente, así
  que la base no permite dos.
- **El número se cifra con AES-256-GCM** y queda atado a su dueño. Copiado a la fila de otro cliente, o cambiado en
  la base, no se puede descifrar. Los últimos cuatro dígitos van aparte para mostrarlos sin descifrar.
- **El CVV no se guarda.** Se calcula con HMAC-SHA256 a partir del número, el vencimiento y una llave secreta, y
  siempre da el mismo resultado.
- **La llave viene de `TARJETAS_LLAVE`:** 32 bytes al azar. De ella salen dos, una para el número y otra para el CVV.
  Sin ella, la API no arranca.
- **Los números empiezan con 9322.** Ninguna red de pago real usa números que empiezan con 9, así que ninguno puede
  ser de una persona.
- **Los datos completos se piden con la contraseña.** Los fallos cuentan para el bloqueo de la cuenta. La pantalla
  los oculta a los 30 segundos y la respuesta no se guarda en caché.

## Alternativas

- **Una sola tabla con el rol "Cliente":** es menos código, pero crear una cuenta revelaría qué correos son del
  personal, y fallar la contraseña en la tienda bloquearía a un administrador.
- **Cifrar con Data Protection de ASP.NET Core:** ya está en el proyecto, pero guarda sus llaves en la misma base.
  Quien la copie tendría también con qué descifrar.
- **Guardar el CVV cifrado:** las normas de tarjetas prohíben guardarlo, y no hace falta.
- **Guardar un hash del número para buscarlo:** no hace falta, porque la tarjeta siempre se busca por su dueño.

## Consecuencias

- **Si se cambia o se pierde `TARJETAS_LLAVE`, las tarjetas emitidas dejan de servir.** Cambiarla sin perderlas
  necesitaría guardar con qué llave se cifró cada una.
- **Crear una cuenta revela si ese correo ya tiene una cuenta de cliente.** Evitarlo exige confirmar por correo, y
  este sistema no los envía. El límite por visitante frena a quien pruebe una lista.
- **Nadie comprueba que el correo sea de quien lo escribe,** por la misma razón. Tampoco se puede recuperar una
  contraseña olvidada.
- **Los 30 segundos los cuenta la pantalla.** Una vez entregados los datos, el servidor no puede retirarlos.
