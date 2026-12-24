# 0003. Un solo dominio y sesión en cookies

Estado: aceptada (diciembre de 2026)

## Contexto

El navegador necesita demostrar en cada petición quién es el usuario. El frontend y la API son dos
programas distintos, y la forma de conectarlos define dónde se guarda la sesión.

## Decisión

El navegador solo habla con Next.js. Las rutas `/api` se reenvían al backend por la red interna, así
que para el navegador todo está en el mismo dominio.

```
Navegador ──► Next.js ──► /api/* ──► API ──► PostgreSQL
```

La sesión irá en una cookie con tres protecciones:

- `HttpOnly`: JavaScript no puede leerla, ni siquiera un script malicioso.
- `Secure`: solo viaja por HTTPS.
- `SameSite`: no se envía en peticiones que modifican datos desde otro sitio.

## Alternativas

- **Token en `localStorage`:** cualquier script que logre ejecutarse en la página puede robarlo.
- **API en otro dominio con CORS:** obliga a abrir permisos entre dominios y, si el sitio es otro, a
  desactivar la protección de `SameSite`.
- **Un proxy aparte, como Nginx:** hace lo mismo, pero suma un contenedor. Next.js ya lo incluye.

## Consecuencias

- No hay configuración de CORS, y la API no se publica fuera de Docker.
- El navegador envía la cookie solo, por lo que hace falta protección CSRF. `SameSite` ayuda, pero no
  la reemplaza. Se implementa en la fase 1.
- Next.js fija la dirección de la API **al compilar**. Cambiarla exige construir la imagen de nuevo.
  La tienda publicada no lo necesita: usa el mismo Docker Compose y la misma dirección interna.
- Los navegadores aceptan cookies `Secure` en `http://localhost`, pero no en otra dirección sin HTTPS.
- Next.js reenvía la cabecera `X-Forwarded-For` tal como la manda el cliente. La API no debe confiar
  en ella para identificar a nadie. Desde la fase 9, el frontend la reemplaza por la dirección real
  ([ADR 0011](0011-asistente.md)).
