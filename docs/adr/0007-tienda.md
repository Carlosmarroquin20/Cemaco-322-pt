# 0007. Tienda

Estado: aceptada (diciembre de 2026)

## Contexto

El enunciado pide el header, el footer y el listado de cemaco.com. La tienda la ve cualquiera sin sesión, y
se parece a un sitio real que no es nuestro.

## Decisión

- **Dos páginas:** `/` presenta la tienda y `/productos` lista lo publicado, 20 por página. El inicio era de la
  fase 6; se adelantó para que el listado no cargue con los banners.
- **Las páginas se arman en el servidor.** El navegador recibe la lista ya hecha y la regla de publicación
  sigue en la API. No se envían cookies: la tienda es igual para todos.
- **Cada producto tiene su página,** con sus fotos y hasta cinco similares: los de su misma categoría con el precio
  más cercano. Uno sin publicar responde igual que uno que no existe.
- **Los menús del header usan `popover`,** incluido en el navegador: se cierran con Escape o al hacer clic afuera
  sin escribir JavaScript.
- **Nada se guarda en caché al compilar.** Un producto que se oculta desaparece en la siguiente visita.
- **Lo que no existe se ve desactivado.** El buscador, la cuenta y el carrito dicen "próximamente".
- **Las demás secciones llevan a cemaco.com,** solo a direcciones que ya usan su header o su footer.
- **Se aclara que no es el sitio oficial,** en el footer y en el login, y se pide a los buscadores no mostrarlo.
- **El carrusel cambia solo con un botón.** El movimiento automático distrae y es difícil de seguir con un
  lector de pantalla. En celular, los textos del banner son HTML y no parte de la imagen: si no, no se leerían.
- **La letra está en el proyecto.** Antes se descargaba de Google al compilar, y un corte de red detenía la
  construcción.
- **Los productos de ejemplo entran por la API del panel,** con las mismas validaciones que una persona. Son
  opcionales y la CI los usa para probar el sistema completo.

## Origen de las imágenes

| Imagen | Origen |
|---|---|
| Logo y banners de Navidad, garantía, convivios y app | De Cemaco. Solo para esta prueba: no se pueden usar en un sitio público sin su permiso. |
| Banner de cocina, accesos del inicio y productos de ejemplo | Generadas con IA |
| Letra Inter | Libre, con licencia OFL incluida en `frontend/app/inter/` |

## Alternativas

- **Pedir los productos desde el navegador:** la página llegaría vacía y luego saltaría al llenarse.
- **`next/image`:** agrega estilos en línea, que la política de seguridad bloquea, y guardaría la foto de un
  producto que después se oculta. La API ya entrega miniaturas.
- **Cargar los ejemplos con SQL o al arrancar:** se saltaría las validaciones, o mezclaría datos de prueba con
  los reales.

## Consecuencias

- Si la API no responde, el inicio muestra el mensaje de error aunque solo use los productos en una sección.
- La posición de los menús usa una función reciente de CSS. En un navegador viejo se abren, pero no debajo de su
  botón.
- Si cemaco.com cambia una dirección, el enlace se rompe y hay que corregirlo a mano.
- Si la carga de ejemplos se corta entre crear un producto y subir su foto, al repetirla lo salta. La foto se
  agrega desde el panel.
