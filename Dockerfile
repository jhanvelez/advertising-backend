# syntax=docker/dockerfile:1

# ---------- Base ----------
# Version fija: node:lts es un tag flotante y saltaria a la siguiente
# LTS mayor sin aviso, recompilando los modulos nativos contra otro ABI.
FROM node:24.17-bookworm AS base

WORKDIR /app

COPY package*.json ./


# ---------- Dependencias ----------
FROM base AS deps

RUN npm ci


# ---------- Build ----------
FROM base AS builder

ENV NEXT_TELEMETRY_DISABLED=1

COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Genera .next/standalone (server.js + node_modules minimos).
RUN npm run build


# ---------- Production ----------
FROM node:24.17-bookworm-slim AS production

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

WORKDIR /app

COPY --from=builder --chown=node:node /app/.next/standalone ./
COPY --from=builder --chown=node:node /app/.next/static ./.next/static
COPY --from=builder --chown=node:node /app/public ./public
# Migraciones y utilidades de base de datos (npm run db:migrate dentro del contenedor).
COPY --from=builder --chown=node:node /app/database ./database
COPY --from=builder --chown=node:node /app/scripts ./scripts

# Los archivos subidos viven en el volumen montado en /app/storage.
RUN mkdir -p /app/storage/media && chown -R node:node /app/storage

USER node

EXPOSE 3000

CMD ["node", "server.js"]
