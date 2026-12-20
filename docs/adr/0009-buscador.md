# 0009. Buscador de la tienda

Estado: aceptada (diciembre de 2026)

## Contexto

Quien compra escribe rápido y con errores, o no sabe cómo se llama lo que necesita: "oya varata", "para cortar".
Comparar el texto tal cual dejaría esas búsquedas sin resultados.

## Decisión

- **Las palabras se comparan por cómo suenan.** Casi todos los errores en español conservan el sonido: b y v; s, z
  y c; ll e y; la h. "oya" y "olla" quedan iguales.
- **Si ningún producto tiene la palabra, se perdonan una o dos letras,** según su largo: "licuadra" encuentra
  "Licuadora". Solo en ese caso y sin mirar la descripción; si no, "madera" traería lo que dice "manera".
- **Un vocabulario corto entiende la intención.** "Barata" ordena por precio, "para" o "algo" se ignoran, y
  "cortar" lleva a cuchillos y tablas. Está en un solo archivo, `Vocabulario.cs`.
- **Deben coincidir todas las palabras.** Coincidir en el nombre vale más que en la categoría, y esta más que en la
  descripción.
- **La regla vive en Application y se prueba con los productos de ejemplo,** sin base de datos.
- **Las sugerencias son los cinco primeros resultados** de la misma ruta. Se piden cuando se deja de escribir un
  cuarto de segundo.
- **Las últimas cinco búsquedas se guardan solo en el navegador,** en `localStorage`, y se pueden borrar. No hay
  cuentas de cliente, y guardar en el servidor lo que busca cada visitante sería reunir datos que la tienda no necesita.
- **La barra es un formulario normal:** la búsqueda queda en la dirección y funciona aunque fallen las sugerencias.

## Alternativas

- **Base vectorial:** entiende frases abiertas, pero necesita un modelo de IA que cuesta y tarda en cada letra, no
  compara precios y siempre encuentra algo "parecido" aunque no se venda. Las frases abiertas son del asistente.
- **`pg_trgm` de PostgreSQL:** se probó con estos productos. No encontraba "oya" ni "cosinar", y con "silla" ofrecía
  vajillas.
- **Un buscador aparte, como Elasticsearch:** otro servicio que mantener y proteger, para un catálogo pequeño.

## Consecuencias

- Cada búsqueda lee todos los productos publicados. Con 1000 tarda unos 30 ms; con muchos miles convendría un
  buscador especializado.
- Si la tienda vende algo muy distinto, hay que ampliar el vocabulario.
- No se busca por SKU: la tienda no lo muestra, y así se podría adivinar letra por letra.
