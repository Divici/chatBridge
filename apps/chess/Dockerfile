FROM node:20-alpine AS base

# Install pnpm
RUN corepack enable && corepack prepare pnpm@10.33.0 --activate

FROM base AS deps
WORKDIR /app
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY patches ./patches
COPY apps/chess/package.json ./apps/chess/
COPY packages/bridge-types/package.json ./packages/bridge-types/
RUN mkdir -p .erb/scripts && echo "console.log('skipped')" > .erb/scripts/postinstall.cjs
RUN pnpm install --frozen-lockfile --filter @chatbridge/chess --filter @chatbridge/bridge-types

FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/apps/chess/node_modules ./apps/chess/node_modules
COPY --from=deps /app/packages/bridge-types/node_modules ./packages/bridge-types/node_modules
COPY packages/bridge-types ./packages/bridge-types
COPY apps/chess ./apps/chess
COPY pnpm-workspace.yaml package.json ./
WORKDIR /app/apps/chess
RUN npx next build

FROM base AS runner
WORKDIR /app
ENV NODE_ENV=production
RUN addgroup --system --gid 1001 nodejs && adduser --system --uid 1001 nextjs
COPY --from=builder /app/apps/chess/.next/standalone ./
COPY --from=builder /app/apps/chess/.next/static ./apps/chess/.next/static
COPY --from=builder /app/apps/chess/public ./apps/chess/public 2>/dev/null || true
USER nextjs
EXPOSE 3000
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"
CMD ["node", "apps/chess/server.js"]
