# 0001. .NET 10 y un solo backend por capas

Estado: aceptada (diciembre de 2026)

## Contexto

El enunciado permite C# o Python en el backend. La aplicación administra productos, sesiones con
dos roles y, como extra, pedidos y pagos de prueba. Se evalúan calidad, legibilidad y seguridad.

## Decisión

Usar .NET 10 con ASP.NET Core y EF Core, en **una sola aplicación** dividida en cuatro capas:

| Capa | Contiene | Depende de |
|---|---|---|
| Domain | Reglas del negocio | Nada |
| Application | Casos de uso | Domain |
| Infrastructure | Base de datos y servicios externos | Application |
| Api | Endpoints y configuración | Infrastructure |

Las reglas del negocio no conocen la base de datos ni HTTP. Una prueba falla si alguien invierte una
dependencia o agrega un paquete externo a Domain.

Los endpoints usan **Minimal APIs**, lo que Microsoft recomienda para proyectos nuevos. Cada archivo
`*Endpoints.cs` cumple el papel de un controller.

## Alternativas

- **Python con FastAPI:** permitido y rápido para empezar. Los tipos se revisan con una herramienta
  aparte; en C# un error de tipos no compila. Sesiones, roles y protección CSRF vienen incluidos en
  ASP.NET Core.
- **Microservicios:** permiten escalar y publicar cada parte por separado. Aquí solo agregarían
  fallas de red y transacciones repartidas entre varias bases.
- **Controllers:** igual de válidos y más conocidos. Con Minimal APIs, las rutas y sus permisos se ven juntos
  al inicio de cada archivo, y la protección CSRF se declara una sola vez para todo el panel.
- **Un solo proyecto sin capas:** menos archivos, pero nada impediría mezclar reglas con SQL.

## Consecuencias

- Cobro, pedido e inventario podrán cambiar en una sola transacción.
- .NET 10 tiene soporte extendido hasta noviembre de 2028.
- Hay más proyectos que en una aplicación mínima, y un cambio puede tocar varias capas.
- Toda la API se publica y escala junta. Si una parte necesitara crecer sola, las capas facilitan
  separarla.
