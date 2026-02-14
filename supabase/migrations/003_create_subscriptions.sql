-- 003: Subscriptions table
create table if not exists public.subscriptions (
  id uuid default gen_random_uuid() primary key,
  user_id uuid not null references public.users(id) on delete cascade,
  name text not null,
  merchant text not null,
  amount decimal(12, 2) not null,
  currency text default 'USD' not null,
  billing_cycle text not null check (billing_cycle in ('weekly', 'monthly', 'quarterly', 'yearly')),
  next_billing_date date,
  category text,
  status text default 'active' check (status in ('active', 'paused', 'cancelled', 'trial')),
  detected_via text default 'manual' check (detected_via in ('manual', 'email', 'ai')),
  cancellation_url text,
  notes text,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);

-- Add FK from transactions to subscriptions
alter table public.transactions
  add constraint fk_transactions_subscription
  foreign key (subscription_id) references public.subscriptions(id) on delete set null;

create index if not exists idx_subscriptions_user_id on public.subscriptions(user_id);
create index if not exists idx_subscriptions_status on public.subscriptions(status);
create index if not exists idx_subscriptions_next_billing on public.subscriptions(next_billing_date);
