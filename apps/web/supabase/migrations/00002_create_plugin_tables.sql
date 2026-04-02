-- Plugin registry
create table if not exists plugins (
  id text primary key,
  name text not null,
  description text not null,
  version text not null default '1.0.0',
  url text not null,
  icon text,
  auth_required boolean not null default false,
  auth_provider text,
  auth_scopes text[],
  enabled boolean not null default true,
  tools jsonb not null default '[]'::jsonb,
  sandbox jsonb not null default '{"allowScripts": true, "allowSameOrigin": false}'::jsonb,
  created_at timestamptz default now()
);

-- App sessions track active plugin instances per conversation
create table if not exists app_sessions (
  id uuid default gen_random_uuid() primary key,
  conversation_id uuid not null references conversations(id) on delete cascade,
  plugin_id text not null references plugins(id),
  user_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'active' check (status in ('active', 'completed', 'error')),
  app_state jsonb default '{}'::jsonb,
  context_summary text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index idx_app_sessions_conversation on app_sessions(conversation_id, status);
create index idx_app_sessions_user on app_sessions(user_id);

-- RLS
alter table app_sessions enable row level security;

create policy "Users can view own app sessions" on app_sessions for select using (auth.uid() = user_id);
create policy "Users can create own app sessions" on app_sessions for insert with check (auth.uid() = user_id);
create policy "Users can update own app sessions" on app_sessions for update using (auth.uid() = user_id);

-- plugins table is readable by all authenticated users (public registry)
alter table plugins enable row level security;
create policy "Authenticated users can view enabled plugins" on plugins for select using (auth.role() = 'authenticated' and enabled = true);
