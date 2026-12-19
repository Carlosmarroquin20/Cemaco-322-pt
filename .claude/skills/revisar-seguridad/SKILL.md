---
name: revisar-seguridad
description: Revisa la seguridad de un cambio de Cemaco 322 PT. Usar cuando el cambio toque endpoints, sesiones, permisos, validación, imágenes, secretos, logs, Docker o CI, y siempre al cerrar una fase.
---

# Revisar la seguridad de un cambio

Pregunta base: ¿qué puede hacer alguien que llama a la API directamente, sin pasar por la interfaz?

## Qué buscar

1. **Permisos**
   - Todo endpoint del panel exige sesión y rol en el backend. Un Colaborador que elimina recibe 403.
   - Una sesión de cliente no sirve en el panel, ni al revés.
2. **Recursos de otro usuario**
   - Cada consulta por id filtra también por el dueño, tomado de la sesión y no de la petición.
   - Un recurso ajeno responde igual que uno inexistente.
3. **Validación**
   - El backend valida tipo, rango y longitud de toda entrada, aunque el frontend ya lo haga.
   - Las consultas usan parámetros; nunca texto concatenado.
   - La API pública no devuelve el inventario exacto ni campos internos.
4. **Imágenes**
   - Se comprueba el contenido real, no la extensión. Solo JPG, PNG y WebP; SVG se rechaza.
   - Hay límite de peso y de dimensiones, nombre generado por el servidor y nueva codificación.
5. **Sesiones**
   - Cookies `HttpOnly`, `Secure` y `SameSite`, con protección CSRF en lo que modifica datos.
   - Los mensajes de login no revelan si el correo existe.
6. **Secretos**
   - Ninguno en el código, las pruebas, las imágenes de Docker ni el historial de git.
   - Si falta uno, la API no arranca y dice cuál, sin mostrar su valor.
7. **Logs y errores**
   - Sin contraseñas, cookies, tokens, números de tarjeta ni cadenas de conexión.
   - Los errores salen como ProblemDetails, sin trazas ni SQL.
8. **Docker y CI**
   - Sin root, solo los puertos necesarios, imágenes por digest y acciones por SHA.

## Cómo reportar

Para cada hallazgo: gravedad, `archivo:línea`, cómo se explota paso a paso y la corrección. No
reportes riesgos sin un camino de ataque. Anota en `docs/notas-seguridad.md` las medidas nuevas y
los riesgos que se aceptan.
