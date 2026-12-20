# 0008. Categorías administrables

Estado: aceptada (diciembre de 2026)

## Contexto

Las cuatro categorías estaban fijas en el código, porque parecía que nadie necesitaría otras. Al usar el panel
se vio lo contrario: agregar una exigía programar y volver a publicar el sistema.

## Decisión

- **Una tabla con su nombre, y cada producto guarda el id de la suya.** Renombrar una categoría no toca los
  productos ni rompe los enlaces a su filtro.
- **Crear y renombrar, todo el personal; eliminar, solo el Administrador.** Igual que con los productos.
- **No se elimina una categoría con productos.** Lo impide la base, así que vale también si alguien crea un
  producto en ese mismo instante. Cuentan los productos eliminados, porque su registro se conserva.
- **No se repiten nombres.** La base los compara sin distinguir mayúsculas ni tildes: "Jardin" y "jardín" son la
  misma.
- **La tienda y el formulario piden la lista a la API.** Una categoría nueva aparece sola en los dos.

## Alternativas

- **Seguir con la lista fija:** es más simple, pero cada cambio necesita un programador.
- **Escribir la categoría como texto en cada producto:** aparecerían "Ollas" y "ollas" como distintas, y
  renombrar obligaría a cambiar todos los productos.
- **Al eliminar, dejar sus productos sin categoría:** habría que decidir cómo se ven en el filtro y en los
  similares. Es más claro pedir que se muevan antes.

## Consecuencias

- El filtro usa el id en la dirección (`?categoria=01a29...`). No se lee bien, pero no cambia al renombrar.
- Una categoría sin productos publicados también aparece en la tienda y, al elegirla, se avisa que está vacía.
- Si dos personas renombran la misma categoría a la vez, queda el último nombre. Es un solo dato y se ve en la
  lista, así que no se controla la versión como en los productos.
- Si un producto se eliminó estando en una categoría, esa ya no se puede eliminar. Se puede renombrar y usar
  para otra cosa.
