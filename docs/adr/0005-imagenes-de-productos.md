# 0005. Imágenes de productos

Estado: aceptada (diciembre de 2026)

## Contexto

El personal sube archivos y la tienda los muestra a cualquiera. Un archivo puede mentir sobre lo que
es, traer código escondido, revelar dónde se tomó la foto o estar hecho para agotar la memoria.

## Decisión

Nunca se guarda el archivo recibido. Se abre y se crea una **imagen nueva**, que es la que se guarda.

| Paso | Regla | Motivo |
|---|---|---|
| 1. Peso | Hasta 5 MB | Se rechaza antes de leerlo. El resto de la API sigue limitado a 64 KB. |
| 2. Formato | Los primeros bytes deben ser de JPG, PNG o WebP | El nombre y el tipo los escribe quien envía. Además, el código nativo solo recibe esos tres formatos. |
| 3. Dimensiones | Hasta 25 megapíxeles, leídos de la cabecera | Un archivo de pocos KB puede ocupar varios GB al abrirse. |
| 4. Contenido | Debe abrirse completa | Una imagen cortada se rechaza en vez de rellenarse. |
| 5. Conversión | WebP, de 1600 píxeles por lado como máximo | Pesa menos y pierde los metadatos, incluida la ubicación. Antes se endereza la foto, porque el giro también está en los metadatos. |
| 6. Nombre | Al azar, generado por el servidor | No se puede deducir ni apuntar a otra carpeta. |

- **Dos tamaños:** de cada foto se guarda también una miniatura de 480 píxeles, que se pide con
  `?miniatura=true`. Es la que usan las listas: en las fotos de prueba pesó entre 4 y 8 veces menos. Sigue los
  mismos permisos que la completa.
- **Biblioteca:** SkiaSharp, con licencia MIT y código nativo para Alpine.
- **Dónde se guardan:** en un volumen de Docker. Solo `ImagenStorage` sabe que es una carpeta; para
  usar un servicio en la nube se cambia esa clase.
- **En la base:** una lista de identificadores dentro del producto. La posición es el orden y la primera
  es la principal. Así, el aviso de edición simultánea también protege las imágenes: subir, ordenar y quitar
  exigen la versión del producto que se tenía en pantalla.
- **Quién las ve:** solo se entregan a través de la API. Con sesión del panel, todas. Sin sesión, solo las
  de productos publicados; las demás responden igual que si no existieran.
- **Si algo falla:** se guarda primero el archivo y después la base. Si la base lo rechaza, se borra el
  archivo.

SkiaSharp usa código nativo, donde un error es más grave que en C#. Por eso recibe solo tres formatos,
procesa una imagen a la vez y su contenedor tiene un tope de memoria y de procesos, además de no tener
root ni poder modificar sus archivos.

## Alternativas

- **ImageSharp:** está escrita en C#, que es más seguro, pero exige una licencia comercial a empresas con
  ingresos de un millón de dólares o más.
- **Guardar las imágenes en PostgreSQL:** todo quedaría en un solo lugar, pero la base y sus respaldos
  crecerían mucho.
- **Una tabla de imágenes:** permitiría guardar más datos de cada una. Hoy solo hace falta el orden, y una
  tabla obligaría a mantenerlo a mano.
- **Que Next.js reduzca las fotos:** no ofrece forma de borrar a tiempo las copias que guarda, así que la
  de un producto que se oculta seguiría disponible un rato más.
- **Carpeta pública:** sería más rápido, pero cualquiera con la dirección vería productos sin publicar.

## Consecuencias

- El respaldo debe incluir la base y el volumen.
- Las imágenes se procesan de una en una. Con el máximo de 25 megapíxeles tarda cerca de un segundo.
- De un WebP animado queda solo el primer cuadro.
- Una imagen pública puede quedar hasta una hora en el navegador de quien ya la vio, aunque el producto
  se deje de publicar.
- Eliminar un producto conserva sus imágenes, igual que su registro.
- Si la conexión con la base se pierde justo al confirmar, el producto podría quedar con una imagen que no
  existe. Se quita desde el panel.
- Si el archivo pesa más de 5 MB, la API corta la conexión y Next.js responde 500 en vez de 413. Por
  eso la pantalla revisa el peso antes de enviarlo.
