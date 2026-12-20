# 0010. Carrito sin cuenta

Estado: aceptada (diciembre de 2026)

## Contexto

Quien visita la tienda debe poder armar un carrito sin crear una cuenta. Al pagar, en la fase 10, se le pedirá
sesión y el carrito debe seguir ahí.

## Decisión

- **El carrito se guarda en el navegador, en `localStorage`.** Solo dice qué productos y cuántos de cada uno.
- **El precio nunca se guarda.** Cada vez que se abre el carrito, `POST /api/carrito` devuelve el precio de ese
  momento y separa lo que ya no se vende. Cambiar lo guardado no sirve para pagar menos.
- **Las reglas están en el backend:** hasta 10 unidades de cada producto y 50 productos distintos. El frontend
  repite los límites solo para no enviar algo que la API va a rechazar.
- **Lo que ya no se vende sale sin nombre.** La página lo quita y avisa cuántos fueron. Así no se revela nada de
  un producto despublicado.
- **La ruta es POST porque la lista va en el cuerpo,** pero no guarda nada. Por eso no pide sesión ni token CSRF.

## Alternativas

- **Carrito en el servidor:** necesita una tabla, una cookie para cada visitante sin cuenta y limpiar los carritos
  abandonados. Sirve para verlo en otro dispositivo, que no se pide.
- **Guardar también el precio:** muestra el carrito sin consultar la API, pero con precios viejos.

## Consecuencias

- El carrito es de ese navegador: no pasa al celular ni a otro navegador.
- En una computadora compartida, la siguiente persona lo ve.
- Se pueden pedir hasta 10 unidades aunque haya menos en inventario: la tienda no revela la cantidad exacta. La
  fase 10 la comprobará al pagar.
