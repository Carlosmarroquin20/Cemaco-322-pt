# 0016. Reclamos

Estado: aceptada (diciembre de 2026)

## Contexto

Si un producto llega roto o un pedido no llega, el cliente necesita contarlo y saber qué le respondieron. El alcance
pide además que el asistente pueda proponer un reclamo, pero que el cliente siempre lo confirme.

## Decisión

- **Un reclamo siempre es de un pedido.** El cliente elige uno suyo, un motivo (garantía, devolución, entrega u otro) y
  cuenta qué pasó.
- **Solo puede haber uno sin cerrar por pedido.** Lo exige un índice único en la base, así que dos envíos a la vez no
  abren dos. Al cerrarse, puede abrir otro.
- **Tres estados: Abierto, En revisión y Cerrado.** Para cerrarlo hay que escribir una respuesta, y después ya no
  cambia. Lo atienden los dos roles.
- **Si dos personas lo atienden a la vez, gana la primera.** La otra recibe un aviso y ve cómo quedó. Se usa la misma
  versión de fila que en los productos.
- **El reclamo no guarda a su cliente:** es el dueño del pedido. Guardarlo dos veces permitiría que no coincidan.
- **El asistente solo prepara el texto.** La herramienta `preparar_reclamo` devuelve un motivo y una descripción; el
  cliente elige el pedido, corrige lo que quiera y lo envía desde el formulario. El asistente sigue sin ver pedidos.
- **El borrador viaja en `sessionStorage`,** no en la dirección: ahí quedaría en el historial del navegador y en los
  registros. Sobrevive si antes hay que iniciar sesión y se borra al enviarlo o al cerrar la pestaña.

## Alternativas

- **Que el asistente envíe el reclamo tras un "sí" en el chat:** un texto escondido podría convencerlo de enviarlo sin
  que el cliente lo haya leído.
- **Una conversación con varios mensajes:** es más completa, pero necesita avisos y otra pantalla. Una respuesta basta
  para esta demostración.
- **Devolver el dinero al cerrarlo:** mover dinero exige sus propias reglas y permisos. Hoy eso solo pasa al cancelar.

## Consecuencias

- **No se adjuntan fotos.** Se pueden mostrar en la tienda.
- **El cliente no recibe un aviso cuando le responden,** porque el sistema no envía correos. Lo ve en Mis reclamos.
- **Al abrir uno sin partir de un pedido se ofrecen los 20 más recientes.** Los anteriores se abren desde el pedido.
- **El sistema no revisa los plazos de garantía ni de devolución.** Lo decide la persona que responde.
