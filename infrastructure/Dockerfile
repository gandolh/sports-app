FROM node:24.22.1-alpine AS proddeps
WORKDIR /app
COPY package.json package-lock.json ./
COPY shared/package.json ./shared/
COPY client/package.json ./client/
COPY server/package.json ./server/
RUN npm ci --omit=dev -w @sports-app/server --include-workspace-root

FROM node:24.22.1-alpine AS build
WORKDIR /app
COPY package.json package-lock.json tsconfig.base.json ./
COPY shared/package.json ./shared/
COPY client/package.json ./client/
COPY server/package.json ./server/
RUN npm ci -w @sports-app/server
COPY shared ./shared
COPY server ./server
RUN npm run build -w @sports-app/server

FROM node:24.22.1-alpine AS prod
LABEL org.opencontainers.image.title="sports-app state service"
WORKDIR /app
COPY --from=proddeps /app/node_modules ./node_modules
COPY package.json ./
COPY shared ./shared
COPY server/package.json ./server/
COPY server/vendor ./server/vendor
COPY --from=build /app/server/dist ./server/dist
ENV NODE_ENV=production \
    SPORTS_APP_HOST=0.0.0.0 \
    SPORTS_APP_PORT=8794 \
    SPORTS_APP_DB=/data/app.db
VOLUME /data
EXPOSE 8794
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s \
  CMD wget -qO- "http://127.0.0.1:${SPORTS_APP_PORT}/api/health" || exit 1
CMD ["node", "server/dist/server.js"]
