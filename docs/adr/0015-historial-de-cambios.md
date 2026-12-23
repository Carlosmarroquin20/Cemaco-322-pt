# 0015. Historial de cambios del panel

Estado: aceptada (diciembre de 2026)

## Contexto

Dos o más personas administran el catálogo. Si un precio amanece distinto o falta un producto, hay que poder saber
quién lo hizo, cuándo y qué valor tenía. Los pedidos ya guardaban a su responsable; los productos y las categorías, no.

## Decisión

- **Se registra crear, editar y eliminar** un producto o una categoría, y también los cambios de sus imágenes. Si se
  guarda sin cambiar nada, no se registra.
- **`GuardarAsync` recibe el registro junto con el cambio** y los dos van en la misma transacción. Como es un parámetro
  obligatorio, el código no compila si alguien guarda un producto y olvida decidir qué se registra.
- **Los detalles se guardan ya escritos:** "Precio: Q90.00 → Q80.00". Así se entienden aunque después cambie el nombre
  de una categoría o se elimine.
- **La API puede agregar y leer registros, pero no cambiarlos ni borrarlos.** La migración le quita ese permiso a su
  usuario de la base.
- **Solo lo ve el Administrador.** Muestra el correo y el trabajo de todo el personal.

## Alternativas

- **Registrar todo solo, con un interceptor de EF Core:** no habría que tocar los servicios, pero también registraría
  cada venta como un cambio de inventario, y la regla de qué se guarda quedaría escondida.
- **Un disparador en PostgreSQL:** registraría incluso los cambios hechos a mano en la base, pero la base no sabe quién
  inició sesión en el panel.
- **Guardar el producto completo antes y después:** permitiría deshacer, que nadie pidió, y la pantalla tendría que
  comparar los dos.

## Consecuencias

- **Las ventas y las cancelaciones no aparecen aquí,** aunque cambian el inventario. Están en los pedidos.
- **De la descripción solo se guarda que cambió,** no el texto anterior: puede tener 2000 caracteres.
- **No hay registros anteriores a esta fase.** No se inventaron para los productos que ya existían.
- **Los usuarios se agregaron después:** también queda quién crea, suspende o reactiva una cuenta
  ([ADR 0017](0017-usuarios-del-panel.md)).
- **El historial crece sin límite.** Son pocas filas por día; si llegara a pesar, habría que archivar las viejas.
