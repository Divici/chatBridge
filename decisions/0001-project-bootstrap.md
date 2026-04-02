# ADR 0001: Project Bootstrap — Architecture Decisions

## Status
Accepted

## Date
2026-04-02

## Context
TutorMeAI needs a web-based AI chat platform with plugin support. The existing codebase is a Chatbox Electron app. We are doing a full rewrite as a web application.

## Decisions

### 1. Next.js Monorepo over Electron Wrapper

**Decision**: Rewrite as a Next.js 15 App Router monorepo instead of wrapping or extending the Electron app.

**Rationale**:
- Web-first deployment reaches more users without desktop install
- App Router provides server components, streaming, and API routes in one framework
- Monorepo allows independent plugin development and deployment
- Electron added complexity (IPC, native modules) we don't need for a web platform

**Consequences**:
- Lose offline support and desktop integration
- Must handle deployment of 4 separate web services
- Existing Electron code is not reusable

### 2. Supabase over Prisma + Custom Auth

**Decision**: Use Supabase (Auth + Postgres + Row-Level Security) instead of Prisma ORM with NextAuth.js.

**Rationale**:
- Auth, database, and security in one managed service
- Row-Level Security enforces access at the database level
- Built-in OAuth providers for Google Calendar plugin
- Faster to set up than custom auth stack

**Consequences**:
- Vendor lock-in to Supabase
- Less migration flexibility than raw Prisma
- Must learn Supabase-specific patterns (RLS policies, client setup)

### 3. pnpm Workspaces (no Turborepo)

**Decision**: Use pnpm workspaces for monorepo management without Turborepo.

**Rationale**:
- Simpler setup — pnpm handles dependency linking natively
- Four small apps don't need build caching yet
- Reduces tooling complexity

**Consequences**:
- No parallel task execution or build caching
- May need to add Turborepo later if build times increase

### 4. Railway Deployment

**Decision**: Deploy all 4 apps as separate Railway services.

**Rationale**:
- Each plugin app needs its own server (not just static files)
- Railway handles multi-service projects well
- Supports standalone Next.js output mode
- Better for backend-heavy services than Vercel

**Consequences**:
- More infrastructure configuration than single Vercel deploy
- Need to manage inter-service communication via URLs
- Less edge optimization than Vercel's CDN

### 5. OpenRouter for LLM Access

**Decision**: Use OpenRouter via Vercel AI SDK instead of direct LLM provider APIs.

**Rationale**:
- Single API for multiple LLM providers (GPT-4, Claude, etc.)
- Easy model switching without code changes
- Vercel AI SDK provides streaming, tool calling, and structured output

**Consequences**:
- Additional proxy latency
- Dependency on OpenRouter availability
- Cost markup over direct API access
