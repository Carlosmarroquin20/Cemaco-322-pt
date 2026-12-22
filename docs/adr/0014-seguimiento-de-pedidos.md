# 0014. Seguimiento de pedidos

Estado: aceptada (diciembre de 2026)

## Contexto

El personal prepara cada pedido y el cliente quiere saber en qué va. Los puntos 18 a 21 de `docs/alcance.md` piden que
no se salten estados, que solo el Administrador cancele, que el cliente vea el avance sin recargar y que cada cambio
guarde quién lo hizo y cuándo.

## Decisión

- **El orden de los estados está en `Pedido`.** Solo acepta el que sigue, según sea a domicilio o en tienda. El panel
  recibe cuál es y muestra un solo botón.
- **El panel envía el estado que la persona vio como siguiente, no la orden "avanza".** Si dos empleados pulsan a la
  vez, el segundo recibe un 409 en lugar de saltar un paso sin querer.
- **Se cancela solo mientras los productos están en la tienda:** Recibido, Preparando o Listo para recoger. Después
  habría que recuperarlos, y eso es una devolución.
- **Cancelar devuelve el dinero y el inventario en la misma transacción.** El pedido se bloquea antes de revisarlo, así
  que dos cancelaciones no devuelven dos veces.
- **Los bloqueos van siempre en el mismo orden: pedido, tarjeta y productos.** El pago usa el mismo, y por eso ninguno
  se queda esperando al otro para siempre.
- **Cada cambio es una fila con el estado, la fecha y el correo de quien lo hizo.** El pedido y el estado forman la
  llave: la base no acepta el mismo estado dos veces.
- **La página del cliente se vuelve a pedir cada 15 segundos.** Deja de hacerlo si el pedido terminó o si la pestaña
  está oculta.

## Alternativas

- **Avisar al navegador con WebSocket o SSE:** el cambio se vería al instante, pero exige mantener una conexión por
  cliente. Un pedido cambia pocas veces al día.
- **Guardar solo el estado actual:** más simple, pero no dice quién hizo cada cambio ni permite mostrar las fechas.
- **Permitir regresar un estado:** corregiría un clic equivocado, pero el alcance pide un orden fijo y el cliente vería
  retroceder su pedido.

## Consecuencias

- **El personal ve el nombre, el teléfono y la dirección de cada pedido.** Los necesita para entregarlo.
- **El cliente ve las fechas, pero no quién hizo cada cambio.** Ese dato es del personal.
- **Los productos de un pedido cancelado vuelven a la venta en el momento.** Si uno se eliminó del catálogo, su
  inventario no se corrige porque ya no se vende.
- **Los pedidos anteriores quedaron como Recibido,** con la fecha en que se pagaron.
