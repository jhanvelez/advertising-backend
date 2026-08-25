# syntax=docker/dockerfile:1

# ---------- Base ----------
# Version fija: node:lts es un tag flotante y saltaria a la siguiente
# LTS mayor sin aviso, recompilando los modulos nativos contra otro ABI.
FROM node:24.17-bookworm AS base

WORKDIR /app

# Toolchain requerido por los modulos nativos (bcrypt, pg, tesseract.js)
RUN apt-get update && apt-get install -y --no-install-recommends \
  python3 \
  make \
  g++ \
  && rm -rf /var/lib/apt/lists/*

COPY package*.json ./


# ---------- Dependencias de produccion ----------
FROM base AS prod-deps

RUN npm ci --omit=dev


# ---------- Build ----------
FROM base AS builder

RUN npm ci

COPY . .
RUN npm run build


# ---------- Production ----------
FROM node:24.17-bookworm-slim AS production

ENV NODE_ENV=production

WORKDIR /app

COPY --from=prod-deps --chown=node:node /app/node_modules ./node_modules
COPY --from=builder --chown=node:node /app/dist ./dist
COPY --chown=node:node package*.json ./

# La app escribe librerias H5P en /app/h5p-libraries en tiempo de ejecucion
USER node

EXPOSE 3000

CMD ["node", "dist/main.js"]
