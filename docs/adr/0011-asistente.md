# 0011. Asistente de compras

Estado: aceptada (diciembre de 2026)

## Contexto

La tienda tiene un asistente que recomienda, compara y propone productos según el presupuesto del cliente. No
puede cambiar precios ni nada del negocio, cada mensaje cuesta dinero y la tienda debe funcionar aunque no haya
llave de API. Los puntos 22 a 27 de `docs/alcance.md` lo describen.

## Decisión

- **Modelo: Gemini 3.5 Flash-Lite**, con el SDK oficial de Google para .NET (`Google.GenAI`). Lo eligió el autor
  por liviano y barato: US$0.30 por millón de tokens de entrada y US$2.50 por millón de salida.
- **Solo el backend llama al modelo.** La llave va en `.env` y nunca llega al navegador.
- **El proveedor queda detrás de `IModeloDelAsistente`.** Las reglas están en Application: herramientas, turnos,
  tope y validación. Así se prueban con un modelo falso, sin gastar. Lo propio de Gemini vive en Infrastructure.
- **El modelo solo tiene herramientas de lectura:**
  - `buscar_productos`;
  - `ver_producto`;
  - `mostrar_productos`;
  - `abrir_producto`, que lleva al cliente a la página de un producto publicado cuando él lo pide;
  - `preparar_reclamo`, que deja escrito un reclamo para que el cliente lo revise y lo envíe.

  No existe ninguna que escriba. Sus argumentos se revisan como cualquier entrada de afuera: formato exacto, ids
  válidos, de 1 a 10 unidades y hasta 6 productos.
- **La búsqueda filtra y ordena por precio en el backend.** Recorre todo lo publicado antes de quedarse con 8, así
  que "el más barato" es de verdad el más barato.
- **Los precios salen de la base.** El modelo los usa para comparar, pero no los escribe. Las tarjetas vienen de
  `CarritoService`, con el precio actual. El cliente agrega cada producto con un botón, que usa el carrito de la
  fase 8.
- **Los saludos y agradecimientos se responden sin llamar al modelo.** Una lista fija de frases cortas ahorra dinero
  en lo que no necesita inteligencia. Si el mensaje trae algo más, va al modelo.
- **Los textos de envíos, garantía, devoluciones y tiendas están una sola vez,** en `PaginaDeServicio`. Los leen las
  páginas y el asistente, así que los dos dicen lo mismo. El costo del envío y las tiendas son los que usa el pago.
  Van en las instrucciones y no en una herramienta: son cortos, y pedirlos costaría una llamada más al modelo.
- **La conversación vive en el navegador.** Cada consulta trae hasta 12 mensajes y 6000 caracteres en total, y los del
  cliente tienen hasta 500. La base no guarda conversaciones, solo cuánto se gastó cada día.
- **Límites:**
  - 20 mensajes por minuto y 200 por hora para cada visitante;
  - 8 consultas al modelo a la vez entre todos. La siguiente espera hasta 10 segundos; si no hay lugar, la API
    responde 503 con `Retry-After` y el chat deja reintentar;
  - hasta 4 llamadas al modelo y 5 herramientas por turno en cada mensaje;
  - hasta 2048 tokens de salida.
- **Tope de US$1 al día, en UTC.** Cada turno suma lo que costó según el uso que informa Gemini. Al llegar al tope,
  la API responde 503, el chat dice "no disponible" y la tienda sigue igual. Pasa lo mismo si falta la llave.
- **La dirección del visitante la pone el frontend.** Next.js no se la informa a la API y reenvía la cabecera
  `X-Forwarded-For` tal como la manda el cliente. `ip-del-visitante.mjs` la reemplaza por la dirección de la
  conexión antes de que Next.js la lea. La API confía en ella porque solo el frontend puede alcanzarla.

## Alternativas

- **Claude:** se propuso, pero el autor prefirió un modelo liviano de Google.
- **Guardar la conversación en el servidor:** pide una tabla, una cookie por visitante y limpiar lo abandonado.
  Para un chat de consulta no aporta nada.
- **Limitar por cookie:** se evita con solo borrarla.
- **Un proxy como Caddy delante del frontend:** sería un contenedor más solo para esto. En la tienda publicada,
  la dirección la informa Cloudflare.
- **Que el modelo escriba el total:** es más simple, pero el modelo puede equivocarse al sumar.

## Consecuencias

- **La tienda publicada tiene a Cloudflare delante,** así que todas las conexiones llegan desde el túnel. Para que
  las visitas no compartan el límite, `CONFIAR_CABECERA_IP` indica al frontend que tome la dirección de
  `x-visitante-ip`, que escribe el Worker. Es seguro mientras el túnel sea la única entrada desde internet y el
  Worker reemplace siempre esa cabecera.
- **El tope se revisa antes de cada respuesta, no durante.** Varias preguntas al mismo tiempo pueden pasarlo por
  centavos.
- **Con una llave gratuita, Google puede usar los mensajes para mejorar sus productos.** El chat pide no escribir
  datos personales.
- **La garantía y las devoluciones son condiciones de demostración,** escritas para este proyecto. Las páginas lo
  dicen y el asistente debe aclararlo, para no presentarlas como las oficiales de Cemaco.
- **Prepara el texto de un reclamo, pero no lo envía.** Las razones están en el [ADR 0016](0016-reclamos.md).
- **Cambiar un texto de servicio exige publicar una versión nueva.** Casi nunca cambian y nadie los edita desde el
  panel.
- **Ninguna prueba automática mide qué tan buenas son las respuestas,** porque dependen del modelo. Se revisan a
  mano.
