---
name: revisar-cambio
description: Revisa la calidad de un cambio de Cemaco 322 PT antes del commit o al cerrar una fase. Busca errores de lógica, casos límite, pruebas faltantes, código sobrante y APIs inventadas. Para permisos y datos sensibles usar revisar-seguridad.
---

# Revisar un cambio

Lee el diff completo y los archivos que toca. Compara el resultado con `docs/alcance.md`: la regla
escrita ahí manda sobre lo que parezca razonable.

## Qué buscar

1. **Lógica y casos límite**
   - Inventario: con 5 no se muestra y con 6 sí. La regla se aplica en el backend.
   - Precio mayor que cero y decimal; inventario entero y nunca negativo.
   - SKU repetido, también cuando dos peticiones llegan a la vez.
   - Un producto eliminado desaparece de la tienda y del panel, pero el registro se conserva.
   - Listas vacías, textos muy largos y peticiones canceladas.
2. **Pruebas**
   - Cada regla nueva tiene una prueba que falla si se quita la regla.
   - Se prueba el comportamiento, no los detalles internos.
3. **Código sobrante**
   - Interfaces con un solo uso sin motivo, parámetros que nadie usa, carpetas para el futuro.
   - Dependencias que se reemplazan con pocas líneas propias.
   - Comentarios que repiten el código.
4. **APIs inventadas**
   - Comprueba que existan los métodos, opciones y versiones nuevos: compilando o en la
     documentación oficial. No lo des por hecho.
5. **Arquitectura y nombres**
   - Las dependencias apuntan hacia Domain. EF Core no sale de Infrastructure.
   - Negocio en español y técnica en inglés, sin mezclar `Producto` y `Product`.

## Cómo reportar

Ordena los hallazgos por gravedad. Para cada uno indica `archivo:línea`, un caso concreto que falla
y la corrección propuesta. Separa lo que comprobaste de lo que solo sospechas. Si no hay hallazgos,
dilo y menciona qué no pudiste revisar.
