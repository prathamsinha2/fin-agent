-- 006: AI conversation history
create table if not exists public.ai_conversations (
  id uuid default gen_random_uuid() primary key,
  user_id uuid not null references public.users(id) on delete cascade,
  title text,
  messages jsonb default '[]' not null,
  model text default 'gpt-4o-mini',
  token_count int default 0,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);

create index if not exists idx_conversations_user_id on public.ai_conversations(user_id);
create index if not exists idx_conversations_updated on public.ai_conversations(updated_at desc);
