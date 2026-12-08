# One Dockerfile, two images: `--target backend` (Medusa API + admin) and `--target storefront` (Next.js).
# docker-compose.yml builds both.
FROM node:22-bookworm-slim AS base
RUN corepack enable && corepack prepare pnpm@10.11.1 --activate
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
COPY patches ./patches
COPY apps/backend/package.json apps/backend/package.json
COPY apps/storefront/package.json apps/storefront/package.json
RUN pnpm install --frozen-lockfile
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1 MEDUSA_DISABLE_TELEMETRY=true

# --- backend --------------------------------------------------------------------------------------------------
FROM base AS backend
WORKDIR /app/apps/backend
RUN npx medusa build && ln -s /app/apps/backend/node_modules .medusa/server/node_modules
ENV NODE_ENV=production
EXPOSE 9000
CMD ["sh", "/app/docker/backend-start.sh"]

# --- storefront -----------------------------------------------------------------------------------------------
FROM base AS storefront-build
WORKDIR /app/apps/storefront
RUN npx next build

FROM node:22-bookworm-slim AS storefront
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=8000 HOSTNAME=0.0.0.0
COPY --from=storefront-build /app/apps/storefront/.next/standalone ./
COPY --from=storefront-build /app/apps/storefront/.next/static ./apps/storefront/.next/static
COPY --from=storefront-build /app/apps/storefront/public ./apps/storefront/public
COPY docker/storefront-start.sh /storefront-start.sh
EXPOSE 8000
CMD ["sh", "/storefront-start.sh"]
