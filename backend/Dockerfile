FROM mcr.microsoft.com/dotnet/sdk:10.0.405-alpine3.25@sha256:13358777d2b00b97ba6b357a97a16907f57a87c36755c8acc78870a0a12f367c AS build
WORKDIR /src

# Primero solo lo que define las dependencias: si cambia el código, no se vuelven a descargar.
COPY global.json dotnet-tools.json Directory.Build.props Directory.Packages.props ./
COPY src/Cemaco.Domain/Cemaco.Domain.csproj src/Cemaco.Domain/packages.lock.json src/Cemaco.Domain/
COPY src/Cemaco.Application/Cemaco.Application.csproj src/Cemaco.Application/packages.lock.json src/Cemaco.Application/
COPY src/Cemaco.Infrastructure/Cemaco.Infrastructure.csproj src/Cemaco.Infrastructure/packages.lock.json src/Cemaco.Infrastructure/
COPY src/Cemaco.Api/Cemaco.Api.csproj src/Cemaco.Api/packages.lock.json src/Cemaco.Api/
RUN dotnet restore src/Cemaco.Api --locked-mode && dotnet tool restore

COPY src src
# SkiaSharp trae código nativo para muchos sistemas; así se incluye solo el de este contenedor.
ARG TARGETARCH
RUN dotnet publish src/Cemaco.Api --configuration Release --no-restore \
    --arch $TARGETARCH --no-self-contained --output /app/api
RUN mkdir /app/imagenes

# La API exige la cadena de conexión para crear el contexto, pero aquí no se conecta a nada.
RUN mkdir /app/migraciones && Database__ConnectionString="Host=solo-para-compilar" \
    dotnet ef migrations bundle --configuration Release \
    --project src/Cemaco.Infrastructure --startup-project src/Cemaco.Api \
    --output /app/migraciones/efbundle

FROM mcr.microsoft.com/dotnet/aspnet:10.0.16-alpine3.25@sha256:1a4be4c6917001c0b73a6274eaac9527babfc805d9b8bc9e2922a7b515daef8d AS runtime
WORKDIR /app
# Instala los parches de seguridad que Alpine publicó después de la imagen base.
RUN apk upgrade --no-cache
# Usuario sin privilegios que ya trae la imagen.
USER $APP_UID

FROM runtime AS migraciones
# El ejecutable se descomprime al iniciar y el resto del contenedor es de solo lectura.
ENV DOTNET_BUNDLE_EXTRACT_BASE_DIR=/tmp
COPY --from=build /app/migraciones .
ENTRYPOINT ["./efbundle"]

FROM runtime AS api
COPY --from=build /app/api .
# Vacía y con su dueño: Docker copia ese permiso al volumen la primera vez.
COPY --from=build --chown=$APP_UID /app/imagenes /imagenes
EXPOSE 8080
ENTRYPOINT ["dotnet", "Cemaco.Api.dll"]
