# Build from the repository root:
#   docker build -f apps/api/Dockerfile -t crsa-api .
FROM node:22-alpine AS build
WORKDIR /app
RUN corepack enable && corepack prepare pnpm@10 --activate
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY packages/shared/package.json packages/shared/
RUN pnpm install --frozen-lockfile
COPY apps/api ./apps/api
COPY packages/shared ./packages/shared
RUN pnpm --filter @crsa/shared build
RUN pnpm --filter @crsa/api build

FROM node:22-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
RUN corepack enable && corepack prepare pnpm@10 --activate
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY packages/shared/package.json packages/shared/
RUN pnpm install --frozen-lockfile --prod --filter @crsa/api...
COPY --from=build /app/apps/api/dist ./apps/api/dist
COPY --from=build /app/apps/api/src/database/migrations ./apps/api/dist/database/migrations
COPY --from=build /app/packages/shared/dist ./packages/shared/dist
WORKDIR /app/apps/api
USER node
EXPOSE 3000
# Apply pending migrations, then start. Safe to re-run; drizzle tracks applied files.
CMD ["sh", "-c", "node dist/database/migrate.js && node dist/main.js"]
