# ChatBridge — Local Development & Deployment Guide

---

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [External Service Setup](#external-service-setup)
3. [Running Locally](#running-locally)
4. [Deploying to Railway](#deploying-to-railway)
5. [Post-Deployment Verification](#post-deployment-verification)
6. [Troubleshooting](#troubleshooting)

---

## Prerequisites

Install these before starting:

- **Node.js** 20.x or 22.x ([download](https://nodejs.org))
- **pnpm** 10.17+ (`corepack enable && corepack prepare pnpm@10.33.0 --activate`)
- **Git** (for version control)
- A modern browser (Chrome, Firefox, Edge)

---

## External Service Setup

You need 4 external services configured before running the app. Do these in order.

### 1. Supabase (Database + Auth)

1. Go to [supabase.com](https://supabase.com) and create a new project.
2. Pick a region close to your users, set a strong database password.
3. Wait for the project to finish provisioning (~2 minutes).
4. Go to **Project Settings > API Keys** and copy:
   - `Project URL` (this is your `NEXT_PUBLIC_SUPABASE_URL`)
   - `Publishable` API key (this is your `NEXT_PUBLIC_SUPABASE_ANON_KEY` — safe to expose in the browser)
   - `Secret` API key (this is your `SUPABASE_SERVICE_ROLE_KEY` — never expose this client-side)

5. **Run the database migrations.** Go to **SQL Editor** in the Supabase dashboard and run each file in order. Copy-paste the contents of each file and click "Run":

   ```
   apps/web/supabase/migrations/00001_create_conversations.sql
   apps/web/supabase/migrations/00002_create_plugin_tables.sql
   apps/web/supabase/migrations/00003_create_oauth_tokens.sql
   ```

   Each migration should show "Success. No rows returned." That's correct.

6. **Verify tables exist.** Go to **Table Editor** in the Supabase dashboard. You should see:
   - `conversations`
   - `messages`
   - `plugins`
   - `app_sessions`
   - `oauth_connections`

### 2. OpenRouter (AI/LLM)

1. Go to [openrouter.ai](https://openrouter.ai) and create an account.
2. Go to **Keys** and create a new API key.
3. Copy the key — this is your `OPENROUTER_API_KEY`.
4. Add credits to your account (the free tier has limited usage).

### 3. OpenWeatherMap (Weather Plugin)

1. Go to [openweathermap.org](https://openweathermap.org/api) and sign up.
2. Go to **API keys** in your account.
3. Copy (or generate) an API key — this is your `OPENWEATHERMAP_API_KEY`.
4. Note: New API keys take ~10 minutes to activate. The weather plugin falls back to mock data if the key isn't working yet.

### 4. Google Cloud (Calendar Plugin OAuth)

This is the most involved setup. Skip it if you just want to demo chess and weather — the calendar plugin works with mock data.

1. Go to [console.cloud.google.com](https://console.cloud.google.com).
2. Create a new project (or select an existing one).
3. **Enable the Google Calendar API:**
   - Go to **APIs & Services > Library**
   - Search for "Google Calendar API"
   - Click **Enable**

4. **Configure the OAuth consent screen:**
   - Go to **APIs & Services > OAuth consent screen**
   - Choose **External** user type
   - Fill in the required fields (app name: "ChatBridge", user support email: yours)
   - Add scope: `https://www.googleapis.com/auth/calendar`
   - Add your email as a test user (required while in "Testing" status)
   - Save

5. **Create OAuth credentials:**
   - Go to **APIs & Services > Credentials**
   - Click **Create Credentials > OAuth client ID**
   - Application type: **Web application**
   - Name: "ChatBridge"
   - Authorized redirect URIs — add BOTH:
     - `http://localhost:3000/api/auth/google/callback` (for local dev)
     - `https://your-web-app.railway.app/api/auth/google/callback` (for production — add this after you have the Railway URL)
   - Click **Create**
   - Copy the **Client ID** (`GOOGLE_CLIENT_ID`) and **Client Secret** (`GOOGLE_CLIENT_SECRET`)

---

## Running Locally

### Step 1: Install Dependencies

From the project root:

```bash
pnpm install --filter "@chatbridge/*"
```

This installs dependencies for all 4 apps and the bridge-types package.

### Step 2: Create Environment Files

Create `.env.local` in each app directory. **Never commit these files.**

**`apps/web/.env.local`:**
```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...your-anon-key
SUPABASE_SERVICE_ROLE_KEY=eyJ...your-service-role-key

OPENROUTER_API_KEY=sk-or-v1-...your-openrouter-key

GOOGLE_CLIENT_ID=123456789-abc.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=GOCSPX-...your-secret

NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_CHESS_APP_URL=http://localhost:3001
NEXT_PUBLIC_WEATHER_APP_URL=http://localhost:3002
NEXT_PUBLIC_GCAL_APP_URL=http://localhost:3003
```

**`apps/chess/.env.local`:**
```env
OPENROUTER_API_KEY=sk-or-v1-...your-openrouter-key
```

**`apps/weather/.env.local`:**
```env
OPENWEATHERMAP_API_KEY=your-owm-key
```

**`apps/gcal/.env.local`:**
```env
GOOGLE_CLIENT_ID=123456789-abc.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=GOCSPX-...your-secret
```

### Step 3: Start All Apps

Open 4 terminal windows/tabs and run each app on a different port:

**Terminal 1 — Web (port 3000):**
```bash
cd apps/web
pnpm dev
```

**Terminal 2 — Chess (port 3001):**
```bash
cd apps/chess
pnpm dev -- -p 3001
```

**Terminal 3 — Weather (port 3002):**
```bash
cd apps/weather
pnpm dev -- -p 3002
```

**Terminal 4 — Google Calendar (port 3003):**
```bash
cd apps/gcal
pnpm dev -- -p 3003
```

### Step 4: Open the App

1. Open `http://localhost:3000` in your browser.
2. You should see the login page.
3. Click "Sign up" to create an account (this uses Supabase Auth).
4. After signing up, you'll be redirected to the chat.

### Step 5: Test the Features

**Basic chat:**
- Type any message. You should see a streaming AI response.

**Chess:**
- Type "let's play chess" — the AI should invoke the chess tool, and a chess board iframe should appear.
- Click pieces to move them. The board highlights legal moves.

**Weather:**
- Type "what's the weather in Tokyo?" — the AI calls the weather tool and a weather dashboard appears in the iframe.

**Google Calendar:**
- Type "show my calendar" — if Google OAuth is configured, the AI prompts you to connect. Otherwise, it shows mock data.

### Running Tests

```bash
# Chess engine tests (18 tests)
cd apps/chess && pnpm test

# Type-check all apps
cd apps/web && pnpm typecheck
cd apps/chess && pnpm typecheck
cd apps/weather && pnpm typecheck
cd apps/gcal && pnpm typecheck
cd packages/bridge-types && pnpm typecheck
```

---

## Deploying to Railway

### Step 1: Push to GitLab/GitHub

Make sure your code is pushed to a remote repository. Railway deploys from Git.

```bash
git remote add origin <your-repo-url>
git push -u origin main
```

### Step 2: Create a Railway Project

1. Go to [railway.app](https://railway.app) and sign in.
2. Click **New Project**.
3. Select **Deploy from GitHub repo** (or GitLab).
4. Select your ChatBridge repository.

### Step 3: Create 4 Services

You need 4 separate services in the same Railway project. For each one:

1. Click **New Service > GitHub Repo** (select the same repo).
2. Configure each service as follows:

#### Service: `web`
- **Service Name:** `web`
- **Settings > Build:**
  - Builder: **Dockerfile**
  - Dockerfile Path: `apps/web/Dockerfile`
  - Watch Paths: `apps/web/**`, `packages/bridge-types/**`
- **Settings > Networking:**
  - Generate a public domain (e.g., `chatbridge-web.up.railway.app`)
- **Variables** (add all of these):
  ```
  NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
  NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
  SUPABASE_SERVICE_ROLE_KEY=eyJ...
  OPENROUTER_API_KEY=sk-or-v1-...
  GOOGLE_CLIENT_ID=123456789-abc.apps.googleusercontent.com
  GOOGLE_CLIENT_SECRET=GOCSPX-...
  NEXT_PUBLIC_APP_URL=https://chatbridge-web.up.railway.app
  NEXT_PUBLIC_CHESS_APP_URL=https://chatbridge-chess.up.railway.app
  NEXT_PUBLIC_WEATHER_APP_URL=https://chatbridge-weather.up.railway.app
  NEXT_PUBLIC_GCAL_APP_URL=https://chatbridge-gcal.up.railway.app
  ```

#### Service: `chess`
- **Service Name:** `chess`
- **Settings > Build:**
  - Builder: **Dockerfile**
  - Dockerfile Path: `apps/chess/Dockerfile`
  - Watch Paths: `apps/chess/**`, `packages/bridge-types/**`
- **Settings > Networking:**
  - Generate a public domain (e.g., `chatbridge-chess.up.railway.app`)
- **Variables:**
  ```
  OPENROUTER_API_KEY=sk-or-v1-...
  ```

#### Service: `weather`
- **Service Name:** `weather`
- **Settings > Build:**
  - Builder: **Dockerfile**
  - Dockerfile Path: `apps/weather/Dockerfile`
  - Watch Paths: `apps/weather/**`, `packages/bridge-types/**`
- **Settings > Networking:**
  - Generate a public domain (e.g., `chatbridge-weather.up.railway.app`)
- **Variables:**
  ```
  OPENWEATHERMAP_API_KEY=your-owm-key
  ```

#### Service: `gcal`
- **Service Name:** `gcal`
- **Settings > Build:**
  - Builder: **Dockerfile**
  - Dockerfile Path: `apps/gcal/Dockerfile`
  - Watch Paths: `apps/gcal/**`, `packages/bridge-types/**`
- **Settings > Networking:**
  - Generate a public domain (e.g., `chatbridge-gcal.up.railway.app`)
- **Variables:**
  ```
  GOOGLE_CLIENT_ID=123456789-abc.apps.googleusercontent.com
  GOOGLE_CLIENT_SECRET=GOCSPX-...
  ```

### Step 4: Update Google OAuth Redirect URI

After you have the Railway domain for the `web` service:

1. Go back to [Google Cloud Console > Credentials](https://console.cloud.google.com/apis/credentials).
2. Edit your OAuth client.
3. Add the production redirect URI:
   ```
   https://chatbridge-web.up.railway.app/api/auth/google/callback
   ```
4. Save.

### Step 5: Update Plugin URLs in Web Service

After all 4 services have their domains, make sure the `web` service variables point to the correct URLs:

```
NEXT_PUBLIC_CHESS_APP_URL=https://chatbridge-chess.up.railway.app
NEXT_PUBLIC_WEATHER_APP_URL=https://chatbridge-weather.up.railway.app
NEXT_PUBLIC_GCAL_APP_URL=https://chatbridge-gcal.up.railway.app
```

Railway will automatically redeploy the `web` service when you update variables.

### Step 6: Deploy

Railway deploys automatically when you push to the connected branch. If you need to trigger a manual deploy:

1. Go to the service in the Railway dashboard.
2. Click **Deploy** (or it auto-deploys on git push).
3. Watch the build logs. Each service takes 2-5 minutes to build.

---

## Post-Deployment Verification

After all 4 services are deployed and healthy:

### Health Checks

Visit each service's URL in your browser:
- `https://chatbridge-web.up.railway.app` — should show the login page
- `https://chatbridge-chess.up.railway.app` — should show "Chess" standalone page
- `https://chatbridge-weather.up.railway.app` — should show weather search
- `https://chatbridge-gcal.up.railway.app` — should show calendar (mock data)

### Functional Tests

1. **Sign up** on the web app.
2. **Send a plain message** — verify streaming works.
3. **Type "let's play chess"** — verify the chess board iframe loads.
4. **Type "weather in New York"** — verify the weather dashboard loads.
5. **Type "show my calendar"** — verify auth prompt or mock calendar appears.
6. **Close a plugin** and ask about its results — verify context retention.
7. **Switch between plugins** in the same conversation.

---

## Troubleshooting

### "Unauthorized" on chat messages
- Supabase session expired. Log out and log back in.
- Check that `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are correct.

### Plugin iframe shows blank/error
- Check that the plugin service is running (visit its URL directly).
- Check that `NEXT_PUBLIC_*_APP_URL` env vars in the `web` service match the plugin service URLs.
- Check browser console for CORS or Content-Security-Policy errors.

### Chess board doesn't appear
- The chess app must be running on the expected port (3001 locally, or the Railway URL in production).
- Check browser console for postMessage errors.

### Weather shows mock data
- The `OPENWEATHERMAP_API_KEY` may not be set or hasn't activated yet (new keys take ~10 minutes).
- Check the weather service logs for API errors.

### Google Calendar OAuth fails
- Verify the redirect URI matches exactly (including trailing slashes).
- Make sure your email is added as a test user in the Google Cloud console (required while the app is in "Testing" mode).
- Check that `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` are set in BOTH the `web` and `gcal` services.

### Railway build fails
- Check the Dockerfile paths — they must be relative to the repo root.
- Make sure `pnpm-lock.yaml` is committed (the Dockerfiles use `--frozen-lockfile`).
- If you see "file not found" errors, check that all COPY paths in the Dockerfile match your directory structure.

### "Module not found: @chatbridge/bridge-types"
- The Dockerfile must copy `packages/bridge-types/` and install it alongside the app.
- Verify the `pnpm-workspace.yaml` includes `packages/*`.
