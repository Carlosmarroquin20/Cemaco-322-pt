# 0006. Pantallas del panel

Estado: aceptada (diciembre de 2026)

## Contexto

El personal administra los productos desde el navegador. Varias personas pueden editar lo mismo, la sesión
puede terminar a medio formulario y la política de seguridad bloquea los estilos en línea.

## Decisión

- **El servidor lee y el navegador escribe.** Cada página pide sus datos en el servidor, con la sesión de
  quien la abrió; sin sesión lleva al login. Los cambios salen del navegador, con un token CSRF nuevo cada
  vez.
- **Un cambio a la vez.** Los datos y las imágenes comparten la versión del producto. Mientras uno se guarda,
  los demás botones esperan; si no, el segundo usaría una versión vieja y parecería que otra persona editó.
- **Crear en dos pasos.** Primero se guardan los datos y después se agregan las imágenes, porque una imagen
  necesita un producto al cual pertenecer. Un producto sin imagen no se publica.
- **Los límites se repiten en el formulario** solo para avisar mientras se escribe. La API los revisa siempre
  y es la que decide.
- **Un error no borra lo escrito.** Si la sesión termina, se puede entrar en otra pestaña y volver a guardar.
- **Buscar por nombre o SKU, sin distinguir mayúsculas ni tildes.** Lo hace la base, que revisa todos los
  productos y no solo los de la página.
- **El SKU se escribe o se pide al sistema.** Los generados (`CEM-000123`) salen de un contador de la base, que no
  repite números aunque se creen dos productos a la vez.
- **Estilos con CSS Modules,** incluidos en Next.js.
- **Letra Inter,** servida desde el mismo dominio. La de Cemaco, Helvetica Neue, es de pago.

## Alternativas

- **Una biblioteca de formularios o de componentes:** hay un solo formulario de seis campos, y varias
  bibliotecas agregan estilos en línea.
- **Que la API entregue los límites al formulario:** evitaría repetirlos, pero agrega una ruta y una espera
  para unas reglas que casi no cambian.
- **Ordenar las imágenes arrastrando:** no funciona con teclado. Dos botones sirven para todos.
- **`next/image` en el panel:** no envía la sesión, así que no podría mostrar productos sin publicar.

## Consecuencias

- Si cambia un límite, hay que cambiarlo en `DatosDeProducto.cs` y en `revisar.ts`. Si se olvida el segundo, el
  formulario avisaría mal, pero la API seguiría rechazando lo incorrecto.
- La búsqueda lee todos los productos cada vez. Con miles de ellos haría falta un índice especial.
- Los números de SKU pueden saltarse, por ejemplo si un guardado falla.
- Ante un aviso de edición simultánea hay que recargar, y se pierde lo que no se guardó.
- No hay vista previa de una imagen antes de subirla: la política de seguridad no lo permite.
