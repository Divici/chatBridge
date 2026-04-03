FROM node:20-alpine AS base

# Install pnpm
RUN corepack enable && corepack prepare pnpm@10.33.0 --activate

FROM base AS deps
WORKDIR /app
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY patches ./patches
COPY apps/web/package.json ./apps/web/
COPY packages/bridge-types/package.json ./packages/bridge-types/
# Create stub for root postinstall (references Electron scripts we don't need)
RUN mkdir -p .erb/scripts && echo "console.log('skipped')" > .erb/scripts/postinstall.cjs
RUN pnpm install --frozen-lockfile --filter @chatbridge/web --filter @chatbridge/bridge-types

FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/apps/web/node_modules ./apps/web/node_modules
COPY --from=deps /app/packages/bridge-types/node_modules ./packages/bridge-types/node_modules
COPY packages/bridge-types ./packages/bridge-types
COPY apps/web ./apps/web
COPY pnpm-workspace.yaml package.json ./
WORKDIR /app/apps/web
RUN npx next build

FROM base AS runner
WORKDIR /app
ENV NODE_ENV=production
RUN addgroup --system --gid 1001 nodejs && adduser --system --uid 1001 nextjs
COPY --from=builder /app/apps/web/.next/standalone ./
COPY --from=builder /app/apps/web/.next/static ./apps/web/.next/static
COPY --from=builder /app/apps/web/public ./apps/web/public 2>/dev/null || true
USER nextjs
EXPOSE 3000
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"
CMD ["node", "apps/web/server.js"]
