# Cemaco 322 PT

Prueba técnica: tienda en línea con vista pública y panel de administración. Se evalúan calidad,
legibilidad y seguridad. El autor debe poder explicar cada decisión.

- Qué se construye y en qué fase: `docs/alcance.md`
- Por qué se decidió así: `docs/adr/`
- Medidas y riesgos de seguridad: `docs/notas-seguridad.md`

## Comandos

```
docker compose up --build              # sistema completo en http://localhost:3000

cd backend
dotnet build
dotnet test                            # necesita Docker: usa un PostgreSQL real
dotnet format --verify-no-changes      # sin la opción, corrige el formato
dotnet tool restore                    # una vez, para usar dotnet ef

cd frontend
npm ci
npm run lint                           # npm run format corrige
npm test
npm run build                          # también revisa los tipos

node --test ".claude/hooks/*.test.mjs" # desde la raíz
```

Crear una migración, desde `backend/`. Exige `Database__ConnectionString`, pero no se conecta:

```
dotnet ef migrations add <Nombre> --project src/Cemaco.Infrastructure --startup-project src/Cemaco.Api
```

## Arquitectura

```
Navegador ──► Next.js ──► /api/* ──► API .NET ──► PostgreSQL
```

- **Backend:** Domain no depende de nada; Application depende de Domain; Infrastructure, de
  Application; Api une todo. `ArquitecturaTests` falla si se invierte una dependencia.
- **Reglas del negocio:** van en Domain o Application, nunca en un endpoint ni en el frontend.
- **Migraciones:** corren en su propio contenedor antes de la API. La API nunca migra al arrancar.
- **Frontend:** llama a `/api` con rutas relativas. No hay CORS. `API_URL` se fija al compilar.
- **Configuración:** cada opción se valida al iniciar y el error dice qué variable falta.

## Convenciones

- **Código:** términos del negocio en español y técnicos en inglés: `ProductoService`,
  `CrearProductoAsync`, `IProductoRepository`. Sin mezclar `Producto` y `Product`.
- **Interfaz, documentación y commits:** en español, sin emojis.
- **Comentarios:** pocos, y solo para explicar un porqué que el código no muestra.
- **Código simple:** nada que no se pueda justificar en una frase.
- **Dependencias:** solo si resuelven un problema real, con versión exacta. Verifica versiones y
  opciones en la documentación oficial; no las supongas.
- **Estructura:** sin carpetas, tablas ni interfaces vacías para fases futuras.
- **Pruebas:** van en el mismo commit que el código. Una prueba nueva debe fallar si se quita lo que
  protege.

## Seguridad

- Nunca leas `.env` ni escribas secretos en código, pruebas, logs o documentación.
- Los permisos se verifican en el backend. Ocultar un botón es solo comodidad visual.
- El backend valida toda entrada, aunque el frontend ya lo haga.
- Los tipos que recibe un endpoint son `public`: `AddValidation` ignora los demás sin avisar.
- Los errores salen como ProblemDetails, sin detalles internos.
- Sesión en cookies `HttpOnly`, `Secure` y `SameSite`. Nada de tokens en `localStorage`.
- La API usa el usuario de base de datos sin permiso para cambiar tablas.
- Imágenes de Docker por digest y acciones de GitHub por SHA.
- Toda medida o riesgo nuevo se anota en `docs/notas-seguridad.md`.

## Forma de trabajo

- Una rama por fase: `fase-N/nombre`. Solo se trabaja en la fase acordada.
- Para commits se usa la skill `commits-cemaco`. Se muestra el cambio antes de confirmar.
- No hagas push, merge ni cambios en GitHub sin que el autor lo pida.

## Cómo cerrar una fase

1. Ejecuta todo desde cero: `docker compose down --volumes` (borra los datos locales, pregunta
   antes), `docker compose up --build`, pruebas, formato y hooks.
2. Muestra el resultado real. Si algo falla o no se pudo probar, dilo.
3. Usa las skills `revisar-cambio` y `revisar-seguridad`, y corrige lo importante.
4. Actualiza el estado en `README.md`, los ADR y las notas de seguridad.
5. Explica al autor los conceptos nuevos y detente. No empieces la fase siguiente.
