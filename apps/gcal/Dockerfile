FROM node:20-alpine AS base

# Install pnpm
RUN corepack enable && corepack prepare pnpm@10.33.0 --activate

FROM base AS deps
WORKDIR /app
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY patches ./patches
COPY apps/gcal/package.json ./apps/gcal/
COPY packages/bridge-types/package.json ./packages/bridge-types/
RUN mkdir -p .erb/scripts && echo "console.log('skipped')" > .erb/scripts/postinstall.cjs
RUN pnpm install --frozen-lockfile --filter @chatbridge/gcal --filter @chatbridge/bridge-types

FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/apps/gcal/node_modules ./apps/gcal/node_modules
COPY --from=deps /app/packages/bridge-types/node_modules ./packages/bridge-types/node_modules
COPY packages/bridge-types ./packages/bridge-types
COPY apps/gcal ./apps/gcal
COPY pnpm-workspace.yaml package.json ./
WORKDIR /app/apps/gcal
RUN npx next build

FROM base AS runner
WORKDIR /app
ENV NODE_ENV=production
RUN addgroup --system --gid 1001 nodejs && adduser --system --uid 1001 nextjs
COPY --from=builder /app/apps/gcal/.next/standalone ./
COPY --from=builder /app/apps/gcal/.next/static ./apps/gcal/.next/static
COPY --from=builder /app/apps/gcal/public ./apps/gcal/public 2>/dev/null || true
USER nextjs
EXPOSE 3000
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"
CMD ["node", "apps/gcal/server.js"]
