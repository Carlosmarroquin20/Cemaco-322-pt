# 0002. PostgreSQL como base de datos

Estado: aceptada (diciembre de 2026)

## Contexto

Los datos están relacionados: un producto tiene imágenes y un pedido tiene productos. Hay reglas que
no pueden fallar aunque dos personas actúen a la vez: SKU único, inventario nunca negativo y un solo
cobro por pedido.

## Decisión

Usar PostgreSQL 18, con dos reglas de trabajo:

1. **Las migraciones corren aparte, antes de la API.** Un contenedor las aplica y termina. Si
   fallan, la API no arranca.
2. **Dos usuarios.** El de migraciones crea y cambia tablas. El de la API solo lee y escribe datos.

## Alternativas

- **SQL Server:** se integra igual de bien con .NET. Su edición gratuita tiene límites de tamaño y
  recursos, y las demás requieren licencia.
- **MySQL:** también cumple. PostgreSQL tiene una opción administrada, Neon, prevista para el
  despliegue.
- **MongoDB:** es útil cuando los datos no tienen una forma fija. Aquí la tienen, y las relaciones y
  restricciones son lo importante.
- **Migrar al arrancar la API:** es más simple, pero obliga a dar a la API permiso para cambiar
  tablas.

## Consecuencias

- Reglas como el SKU único podrán protegerse también en la base, por si el código tiene un error.
- Los precios se guardarán como `numeric`, que es exacto, y no como números de punto flotante.
- Si alguien logra ejecutar SQL con el usuario de la API, no puede borrar ni modificar tablas. Sí
  podría leer y cambiar datos.
- Hay dos contraseñas que administrar. Las dos se guardan al crear la base: cambiar `.env` después no
  cambia las de una base existente.
