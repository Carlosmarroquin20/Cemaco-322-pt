FROM node:24.24.0-alpine3.25@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

FROM base AS build
COPY package.json package-lock.json .npmrc ./
RUN npm ci
COPY . .
# Next fija el destino de /api al compilar, por eso es un argumento y no una variable de ejecución.
ARG API_URL
RUN : "${API_URL:?Falta el argumento API_URL}" && npm run build

FROM base
# Instala los parches de seguridad que Alpine publicó después de la imagen base. Quita npm y yarn:
# aquí no se instalan paquetes y sus dependencias también tienen vulnerabilidades.
RUN apk upgrade --no-cache && rm -r /usr/local/lib/node_modules /opt/yarn-*
ENV NODE_ENV=production HOSTNAME=0.0.0.0 PORT=3000
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static
COPY --from=build /app/public ./public
COPY --from=build /app/ip-del-visitante.mjs ./
USER node
EXPOSE 3000
CMD ["node", "--import", "./ip-del-visitante.mjs", "server.js"]
