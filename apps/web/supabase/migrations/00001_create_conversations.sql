-- conversations table
create table if not exists conversations (
  id uuid default gen_random_uuid() primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'New conversation',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index idx_conversations_user_updated on conversations(user_id, updated_at desc);

-- messages table
create table if not exists messages (
  id uuid default gen_random_uuid() primary key,
  conversation_id uuid not null references conversations(id) on delete cascade,
  role text not null check (role in ('user', 'assistant', 'system', 'tool')),
  content text not null,
  metadata jsonb default '{}'::jsonb,
  created_at timestamptz default now()
);

create index idx_messages_conversation_created on messages(conversation_id, created_at asc);

-- RLS
alter table conversations enable row level security;
alter table messages enable row level security;

-- conversations: users can only access their own
create policy "Users can view own conversations" on conversations for select using (auth.uid() = user_id);
create policy "Users can create own conversations" on conversations for insert with check (auth.uid() = user_id);
create policy "Users can update own conversations" on conversations for update using (auth.uid() = user_id);
create policy "Users can delete own conversations" on conversations for delete using (auth.uid() = user_id);

-- messages: users can access messages in their own conversations
create policy "Users can view messages in own conversations" on messages for select using (
  exists (select 1 from conversations where conversations.id = messages.conversation_id and conversations.user_id = auth.uid())
);
create policy "Users can insert messages in own conversations" on messages for insert with check (
  exists (select 1 from conversations where conversations.id = messages.conversation_id and conversations.user_id = auth.uid())
);
create policy "Users can delete messages in own conversations" on messages for delete using (
  exists (select 1 from conversations where conversations.id = messages.conversation_id and conversations.user_id = auth.uid())
);

-- Auto-update conversations.updated_at when a message is inserted
create or replace function update_conversation_updated_at()
returns trigger as $$
begin
  update conversations set updated_at = now() where id = new.conversation_id;
  return new;
end;
$$ language plpgsql;

create trigger trg_update_conversation_on_message
after insert on messages
for each row execute function update_conversation_updated_at();
