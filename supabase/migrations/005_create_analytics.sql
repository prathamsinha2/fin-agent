-- 005: Spending analytics — cached aggregations
create table if not exists public.spending_analytics (
  id uuid default gen_random_uuid() primary key,
  user_id uuid not null references public.users(id) on delete cascade,
  period_type text not null check (period_type in ('daily', 'weekly', 'monthly', 'yearly')),
  period_start date not null,
  period_end date not null,
  total_spend decimal(12, 2) default 0,
  subscription_spend decimal(12, 2) default 0,
  one_time_spend decimal(12, 2) default 0,
  category_breakdown jsonb default '{}',
  transaction_count int default 0,
  top_merchants jsonb default '[]',
  ai_insights jsonb default '[]',
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null,
  unique (user_id, period_type, period_start)
);

create index if not exists idx_analytics_user_period on public.spending_analytics(user_id, period_type, period_start);
