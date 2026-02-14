-- 007: User preferences
create table if not exists public.user_preferences (
  id uuid default gen_random_uuid() primary key,
  user_id uuid unique not null references public.users(id) on delete cascade,
  monthly_budget decimal(12, 2),
  category_budgets jsonb default '{}',
  notification_email boolean default true,
  notification_push boolean default true,
  notification_renewal_days int default 3,
  notification_budget_threshold decimal(3, 2) default 0.80,
  currency text default 'USD',
  timezone text default 'America/New_York',
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);

create index if not exists idx_preferences_user_id on public.user_preferences(user_id);
