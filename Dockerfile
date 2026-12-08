FROM node:20-alpine AS base
RUN corepack enable && corepack prepare pnpm@12.26.0 --activate
WORKDIR /app

# Install dependencies
FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY apps/admin/package.json apps/admin/
COPY packages/database/package.json packages/database/
COPY packages/database/prisma packages/database/prisma
RUN pnpm install --frozen-lockfile
RUN cd packages/database && npx prisma generate

# Build API
FROM deps AS build
COPY apps/api apps/api
COPY packages/database packages/database
COPY turbo.json tsconfig.json ./
RUN pnpm --filter @varkaya/api build

# Production
FROM base
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/apps/api/node_modules ./apps/api/node_modules
COPY --from=build /app/apps/api/dist ./apps/api/dist
COPY --from=build /app/apps/api/package.json ./apps/api/
COPY --from=build /app/packages/database ./packages/database
RUN mkdir -p uploads
EXPOSE 4000
CMD ["node", "apps/api/dist/index.js"]
