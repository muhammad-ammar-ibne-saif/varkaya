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
RUN pnpm install --frozen-lockfile

# Generate Prisma client
FROM deps AS prisma
COPY packages/database/prisma packages/database/prisma
RUN cd packages/database && npx prisma generate

# Build API
FROM prisma AS api-build
COPY apps/api apps/api
COPY packages/database packages/database
COPY turbo.json ./
RUN pnpm --filter @varkaya/api build

# Build Web (storefront)
FROM prisma AS web-build
COPY apps/web apps/web
COPY packages/database packages/database
COPY turbo.json ./
RUN pnpm --filter @varkaya/web build

# Build Admin
FROM prisma AS admin-build
COPY apps/admin apps/admin
COPY packages/database packages/database
COPY turbo.json ./
RUN pnpm --filter @varkaya/admin build

# Production API
FROM base AS api
COPY --from=api-build /app/node_modules ./node_modules
COPY --from=api-build /app/apps/api/dist ./apps/api/dist
COPY --from=api-build /app/apps/api/package.json ./apps/api/
COPY --from=api-build /app/packages/database ./packages/database
RUN mkdir -p uploads
EXPOSE 4000
CMD ["node", "apps/api/dist/index.js"]

# Production Web
FROM base AS web
COPY --from=web-build /app/apps/web/.next/standalone ./
COPY --from=web-build /app/apps/web/.next/static ./apps/web/.next/static
COPY --from=web-build /app/apps/web/public ./apps/web/public
EXPOSE 3000
CMD ["node", "apps/web/server.js"]

# Production Admin
FROM base AS admin
COPY --from=admin-build /app/apps/admin/.next/standalone ./
COPY --from=admin-build /app/apps/admin/.next/static ./apps/admin/.next/static
EXPOSE 3001
CMD ["node", "apps/admin/server.js"]
