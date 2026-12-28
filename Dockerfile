# syntax=docker/dockerfile:1

FROM node:22.23.5-bookworm-slim AS deps
WORKDIR /app
COPY package.json yarn.lock .npmrc ./
COPY apps/backend/package.json apps/backend/package.json
COPY apps/storefront-astro/package.json apps/storefront-astro/package.json
RUN yarn install --frozen-lockfile --network-timeout 600000 \
  && yarn cache clean

FROM deps AS backend
COPY scripts scripts
COPY apps/backend apps/backend
WORKDIR /app/apps/backend
# The admin is served from public/, but Medusa builds it into .medusa/.
RUN yarn build \
  && mkdir -p public \
  && ln -sfn ../.medusa/server/public/admin public/admin
ENV NODE_ENV=production
EXPOSE 9000
CMD ["sh", "/app/scripts/start-backend.sh"]

FROM deps AS storefront
COPY apps/storefront-astro apps/storefront-astro
WORKDIR /app/apps/storefront-astro
# PUBLIC_* values become part of the build. Everything else about the shop is
# read from the backend while it runs.
ARG PUBLIC_BASE_URL=http://localhost:8000
ARG PUBLIC_GOOGLE_SITE_VERIFICATION
ARG PUBLIC_BING_SITE_VERIFICATION
ENV PUBLIC_BASE_URL=$PUBLIC_BASE_URL \
    PUBLIC_MEDUSA_BACKEND_URL=/medusa-api \
    ASTRO_TELEMETRY_DISABLED=1 \
    NODE_ENV=production
RUN PUBLIC_GOOGLE_SITE_VERIFICATION="$PUBLIC_GOOGLE_SITE_VERIFICATION" \
    PUBLIC_BING_SITE_VERIFICATION="$PUBLIC_BING_SITE_VERIFICATION" \
    yarn astro build
ENV HOST=0.0.0.0 \
    PORT=8000 \
    IMAGE_CACHE_DIR=/app/apps/storefront-astro/.cache/img
EXPOSE 8000
CMD ["node", "./dist/server/entry.mjs"]
