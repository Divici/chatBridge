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

Supabase gives you a Postgres database and user authentication in one service. No repo connection needed — you set it up entirely through their website.

#### A. Create a Supabase Account and Project

1. Go to [supabase.com](https://supabase.com) and click **Start your project** (or **Sign Up**).
2. Sign up with GitHub, Google, or email — whatever is easiest.
3. Once logged in, you'll see the Supabase dashboard. Click **New Project**.
4. Fill in:
   - **Organization**: Select your default org (or create one — just give it any name like "Personal").
   - **Project name**: `chatbridge` (or any name you like)
   - **Database password**: Click **Generate a password** and save it somewhere safe. You won't need this password in the app, but you need it if you ever want to connect directly to the database.
   - **Region**: Pick the one closest to you (e.g., "East US" if you're on the US East Coast).
5. Click **Create new project**.
6. Wait for provisioning to finish — you'll see a loading screen for 1-2 minutes. When it's done, you'll see the project dashboard.

#### B. Get Your API Keys

1. In the left sidebar of your project dashboard, click the **gear icon** (⚙️) at the bottom to go to **Project Settings**.
2. Click **API** (under the "Configuration" section in the left sidebar).
3. You'll see a section with your keys. Copy these three values and save them somewhere (a text file, sticky note, etc.):

   | What you see on the page | What to copy | Env var name |
   |--------------------------|-------------|--------------|
   | **Project URL** | The URL that looks like `https://abcdefgh.supabase.co` | `NEXT_PUBLIC_SUPABASE_URL` |
   | **Publishable** API key (under "Project API keys") | The long `eyJ...` string | `NEXT_PUBLIC_SUPABASE_ANON_KEY` |
   | **Secret** API key (click "Reveal" to see it) | The long `eyJ...` string | `SUPABASE_SERVICE_ROLE_KEY` |

   > **Important**: The "Publishable" key is safe to use in browser code. The "Secret" key must ONLY be used on the server — never put it in `NEXT_PUBLIC_` variables.

#### C. Create the Database Tables (Run Migrations)

The app needs 5 tables in the database. You create them by running SQL commands in Supabase's built-in SQL editor. **You do NOT need to connect your code repo to Supabase.** You just paste SQL and click run.

1. In the left sidebar of your project, click **SQL Editor** (it has a `>_` icon).
2. You'll see a blank editor. This is where you paste SQL.

**Migration 1 of 3: Conversations and Messages**

3. Open the file `apps/web/supabase/migrations/00001_create_conversations.sql` in your code editor (VS Code, etc.).
4. Select ALL the text in that file and copy it (Ctrl+A, Ctrl+C).
5. Go back to the Supabase SQL Editor in your browser. Click inside the editor area and paste (Ctrl+V).
6. Click the green **Run** button (or press Ctrl+Enter).
7. You should see a green bar at the bottom saying **"Success. No rows returned."** — this is correct! The SQL created tables, it didn't return data.

**Migration 2 of 3: Plugin Tables**

8. Clear the SQL editor (select all text and delete it, or click **New query** at the top if available).
9. Open `apps/web/supabase/migrations/00002_create_plugin_tables.sql` in your code editor.
10. Copy all the text and paste it into the Supabase SQL Editor.
11. Click **Run**. You should see "Success. No rows returned." again.

**Migration 3 of 3: OAuth Connections**

12. Clear the editor again.
13. Open `apps/web/supabase/migrations/00003_create_oauth_tokens.sql` in your code editor.
14. Copy all the text and paste it into the Supabase SQL Editor.
15. Click **Run**. You should see "Success. No rows returned."

#### D. Verify the Tables Were Created

1. In the left sidebar, click **Table Editor** (it has a grid/table icon).
2. You should see these 5 tables listed on the left side:
   - `conversations`
   - `messages`
   - `plugins`
   - `app_sessions`
   - `oauth_connections`
3. If you click on any table, it will show "No rows found" — that's expected, the tables are empty until you start using the app.

> **If you don't see all 5 tables**: Go back to SQL Editor and check if any migration had an error. Common issues:
> - Running migrations out of order (migration 2 references tables from migration 1)
> - Running the same migration twice (you'll get "already exists" errors — these are harmless due to `if not exists`, but the policies might show "already exists" errors; you can ignore those)

#### E. Disable Email Confirmation (Required for Local Dev)

By default, Supabase requires new users to confirm their email before they can log in. **You must disable this for local development**, otherwise login will fail with a `email_not_confirmed` error.

1. In the left sidebar, click **Authentication** (person icon).
2. Click **Sign In Methods** (under "Configuration" in the left sub-menu).
3. Find the **Email** provider and click on it to expand.
4. Turn **OFF** the toggle for **"Confirm email"**.
5. Click **Save**.

Now users can sign up and immediately log in without needing to check their email.

> **For production**: You may want to re-enable email confirmation and configure a custom SMTP provider under **Authentication > SMTP Settings** so confirmation emails come from your domain.

### 2. OpenRouter (AI/LLM)

OpenRouter is a proxy that gives you access to many AI models (Claude, GPT-4, etc.) through one API key.

1. Go to [openrouter.ai](https://openrouter.ai) and click **Sign In** (top right).
2. Sign in with Google, GitHub, or email.
3. Once logged in, click on your profile icon (top right) and go to **Keys** (or visit [openrouter.ai/keys](https://openrouter.ai/keys) directly).
4. Click **Create Key**.
5. Give it a name like "ChatBridge" and click **Create**.
6. Copy the key that appears (starts with `sk-or-v1-...`). **Save this immediately** — you won't be able to see it again.
7. This is your `OPENROUTER_API_KEY`.
8. **Add credits**: Go to [openrouter.ai/credits](https://openrouter.ai/credits) and add at least $5. Without credits, API calls will fail. (Some free models exist, but the app is configured to use Claude which requires credits.)

### 3. OpenWeatherMap (Weather Plugin)

OpenWeatherMap provides weather data. The free tier is plenty for this project.

1. Go to [openweathermap.org](https://openweathermap.org) and click **Sign In** (top right). If you don't have an account, click **Create an Account**.
2. After signing in, hover over your username (top right) and click **My API keys** (or go to [home.openweathermap.org/api_keys](https://home.openweathermap.org/api_keys)).
3. You'll see a "Default" key already created. Copy it — this is your `OPENWEATHERMAP_API_KEY`.
4. If there's no key, type a name like "ChatBridge" in the "Create key" field and click **Generate**.

> **Important**: New API keys take **up to 10 minutes** to start working. If weather requests fail right after setup, just wait. The weather plugin shows mock data (San Francisco weather) as a fallback, so the app still works while the key activates.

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
pnpm next dev -p 3001
```

**Terminal 3 — Weather (port 3002):**
```bash
cd apps/weather
pnpm next dev -p 3002
```

**Terminal 4 — Google Calendar (port 3003):**
```bash
cd apps/gcal
pnpm next dev -p 3003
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
