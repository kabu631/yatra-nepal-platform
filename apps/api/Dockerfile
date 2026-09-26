# syntax=docker/dockerfile:1
# NestJS API. Build from the repository root (npm workspaces):
#   docker build -f apps/api/Dockerfile -t yatra-api .
FROM node:20-alpine AS base
# Prisma's query engine needs OpenSSL on Alpine.
RUN apk add --no-cache openssl libc6-compat
WORKDIR /app

# ── Build: compile the shared package and the API, generate the Prisma client ──
FROM base AS build
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY packages/shared/package.json packages/shared/
RUN npm ci
COPY packages/shared packages/shared
COPY apps/api apps/api
RUN npm run build --workspace=@yatra/shared \
 && cd apps/api && npx prisma generate && npm run build
# Also the target for one-off jobs that need the Prisma CLI:
#   docker compose run --rm migrate

# ── Production dependencies only ──
FROM base AS prod-deps
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY packages/shared/package.json packages/shared/
# Scripts are skipped (the shared package's "prepare" needs TypeScript); argon2 is
# then rebuilt so its native binary is in place.
RUN npm ci --omit=dev --ignore-scripts --workspace=api --workspace=@yatra/shared \
 && npm rebuild argon2 \
 && mkdir -p apps/api/node_modules

# ── Runtime ──
FROM base AS runtime
ENV NODE_ENV=production \
    PORT=4000 \
    UPLOADS_DIR=/data/uploads
COPY --from=prod-deps /app/node_modules node_modules
COPY --from=prod-deps /app/apps/api/node_modules apps/api/node_modules
COPY --from=build /app/node_modules/.prisma node_modules/.prisma
COPY --from=build /app/packages/shared/package.json packages/shared/
COPY --from=build /app/packages/shared/dist packages/shared/dist
COPY --from=build /app/apps/api/package.json apps/api/
COPY --from=build /app/apps/api/dist apps/api/dist
COPY --from=build /app/apps/api/prisma apps/api/prisma
# Uploaded photos live on a volume so they survive redeploys.
RUN mkdir -p /data/uploads && chown -R node:node /data
VOLUME ["/data/uploads"]
USER node
EXPOSE 4000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -qO- http://127.0.0.1:4000/health > /dev/null || exit 1
CMD ["node", "apps/api/dist/main.js"]
