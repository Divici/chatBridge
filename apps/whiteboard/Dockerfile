FROM node:20-alpine AS base

# Install pnpm
RUN corepack enable && corepack prepare pnpm@10.33.0 --activate

FROM base AS deps
WORKDIR /app
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY patches ./patches
COPY apps/whiteboard/package.json ./apps/whiteboard/
COPY packages/bridge-types/package.json ./packages/bridge-types/
RUN mkdir -p .erb/scripts && echo "console.log('skipped')" > .erb/scripts/postinstall.cjs
RUN pnpm install --frozen-lockfile --filter @chatbridge/whiteboard --filter @chatbridge/bridge-types

FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/apps/whiteboard/node_modules ./apps/whiteboard/node_modules
COPY --from=deps /app/packages/bridge-types/node_modules ./packages/bridge-types/node_modules
COPY packages/bridge-types ./packages/bridge-types
COPY apps/whiteboard ./apps/whiteboard
COPY pnpm-workspace.yaml package.json ./
WORKDIR /app/apps/whiteboard
RUN npx next build

FROM base AS runner
WORKDIR /app
ENV NODE_ENV=production
RUN addgroup --system --gid 1001 nodejs && adduser --system --uid 1001 nextjs
COPY --from=builder /app/apps/whiteboard/.next/standalone ./
COPY --from=builder /app/apps/whiteboard/.next/static ./apps/whiteboard/.next/static
COPY --from=builder /app/apps/whiteboard/public ./apps/whiteboard/public
USER nextjs
EXPOSE 3000
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"
CMD ["node", "apps/whiteboard/server.js"]
