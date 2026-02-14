-- 002: Transactions table — core financial data
create table if not exists public.transactions (
  id uuid default gen_random_uuid() primary key,
  user_id uuid not null references public.users(id) on delete cascade,
  merchant text not null,
  amount decimal(12, 2) not null,
  currency text default 'USD' not null,
  category text,
  type text not null check (type in ('subscription', 'one_time', 'recurring', 'refund')),
  description text,
  transaction_date date not null,
  source text default 'manual' check (source in ('manual', 'email', 'ai_detected')),
  subscription_id uuid,
  ai_confidence decimal(3, 2),
  ai_category_suggestion text,
  ai_processed_at timestamptz,
  metadata jsonb default '{}',
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);

create index if not exists idx_transactions_user_id on public.transactions(user_id);
create index if not exists idx_transactions_date on public.transactions(transaction_date);
create index if not exists idx_transactions_category on public.transactions(category);
create index if not exists idx_transactions_type on public.transactions(type);
