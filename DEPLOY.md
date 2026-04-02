# ChatBridge Deployment Guide

## Railway Setup

### Prerequisites
- Railway account
- Supabase project with schema migrations applied
- Google Cloud OAuth credentials (for gcal)
- OpenRouter API key
- OpenWeatherMap API key

### Services

Create a new Railway project with 4 services:

| Service | Root Directory | Dockerfile | Port |
|---------|---------------|------------|------|
| web | / | apps/web/Dockerfile | 3000 |
| chess | / | apps/chess/Dockerfile | 3000 |
| weather | / | apps/weather/Dockerfile | 3000 |
| gcal | / | apps/gcal/Dockerfile | 3000 |

### Environment Variables

**web:**
- `NEXT_PUBLIC_SUPABASE_URL` — Supabase project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — Supabase anon key
- `SUPABASE_SERVICE_ROLE_KEY` — Supabase service role key
- `OPENROUTER_API_KEY` — OpenRouter API key
- `GOOGLE_CLIENT_ID` — Google OAuth client ID
- `GOOGLE_CLIENT_SECRET` — Google OAuth client secret
- `NEXT_PUBLIC_APP_URL` — The deployed web service URL
- `NEXT_PUBLIC_CHESS_APP_URL` — The deployed chess service URL
- `NEXT_PUBLIC_WEATHER_APP_URL` — The deployed weather service URL
- `NEXT_PUBLIC_GCAL_APP_URL` — The deployed gcal service URL

**chess:**
- `OPENROUTER_API_KEY` — For position analysis (optional)

**weather:**
- `OPENWEATHERMAP_API_KEY` — OpenWeatherMap API key

**gcal:**
- `GOOGLE_CLIENT_ID` — Google OAuth client ID
- `GOOGLE_CLIENT_SECRET` — Google OAuth client secret

### Database Setup
Run the SQL migration files in order against your Supabase project:
1. `apps/web/supabase/migrations/00001_create_conversations.sql`
2. `apps/web/supabase/migrations/00002_create_plugin_tables.sql`
3. `apps/web/supabase/migrations/00003_create_oauth_tokens.sql`
