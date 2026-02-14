-- 009: Row Level Security policies
-- Helper function: get user_id from JWT clerk_id
create or replace function public.get_user_id()
returns uuid
language sql
stable
security definer
as $$
  select id from public.users where clerk_id = auth.jwt() ->> 'sub'
$$;

-- Enable RLS on all tables
alter table public.users enable row level security;
alter table public.transactions enable row level security;
alter table public.subscriptions enable row level security;
alter table public.email_receipts enable row level security;
alter table public.spending_analytics enable row level security;
alter table public.ai_conversations enable row level security;
alter table public.user_preferences enable row level security;
alter table public.merchant_categories enable row level security;

-- Users: can only read/update own row
create policy "Users can view own profile"
  on public.users for select
  using (clerk_id = auth.jwt() ->> 'sub');

create policy "Users can update own profile"
  on public.users for update
  using (clerk_id = auth.jwt() ->> 'sub');

-- Transactions: full CRUD on own data
create policy "Users can view own transactions"
  on public.transactions for select
  using (user_id = public.get_user_id());

create policy "Users can insert own transactions"
  on public.transactions for insert
  with check (user_id = public.get_user_id());

create policy "Users can update own transactions"
  on public.transactions for update
  using (user_id = public.get_user_id());

create policy "Users can delete own transactions"
  on public.transactions for delete
  using (user_id = public.get_user_id());

-- Subscriptions: full CRUD on own data
create policy "Users can view own subscriptions"
  on public.subscriptions for select
  using (user_id = public.get_user_id());

create policy "Users can insert own subscriptions"
  on public.subscriptions for insert
  with check (user_id = public.get_user_id());

create policy "Users can update own subscriptions"
  on public.subscriptions for update
  using (user_id = public.get_user_id());

create policy "Users can delete own subscriptions"
  on public.subscriptions for delete
  using (user_id = public.get_user_id());

-- Email receipts: full CRUD on own data
create policy "Users can view own email receipts"
  on public.email_receipts for select
  using (user_id = public.get_user_id());

create policy "Users can insert own email receipts"
  on public.email_receipts for insert
  with check (user_id = public.get_user_id());

create policy "Users can update own email receipts"
  on public.email_receipts for update
  using (user_id = public.get_user_id());

create policy "Users can delete own email receipts"
  on public.email_receipts for delete
  using (user_id = public.get_user_id());

-- Spending analytics: read/write own data
create policy "Users can view own analytics"
  on public.spending_analytics for select
  using (user_id = public.get_user_id());

create policy "Users can insert own analytics"
  on public.spending_analytics for insert
  with check (user_id = public.get_user_id());

create policy "Users can update own analytics"
  on public.spending_analytics for update
  using (user_id = public.get_user_id());

-- AI conversations: full CRUD on own data
create policy "Users can view own conversations"
  on public.ai_conversations for select
  using (user_id = public.get_user_id());

create policy "Users can insert own conversations"
  on public.ai_conversations for insert
  with check (user_id = public.get_user_id());

create policy "Users can update own conversations"
  on public.ai_conversations for update
  using (user_id = public.get_user_id());

create policy "Users can delete own conversations"
  on public.ai_conversations for delete
  using (user_id = public.get_user_id());

-- User preferences: read/write own data
create policy "Users can view own preferences"
  on public.user_preferences for select
  using (user_id = public.get_user_id());

create policy "Users can insert own preferences"
  on public.user_preferences for insert
  with check (user_id = public.get_user_id());

create policy "Users can update own preferences"
  on public.user_preferences for update
  using (user_id = public.get_user_id());

-- Merchant categories: readable by all authenticated users
create policy "Authenticated users can view merchant categories"
  on public.merchant_categories for select
  using (auth.role() = 'authenticated');

create policy "Authenticated users can insert merchant categories"
  on public.merchant_categories for insert
  with check (auth.role() = 'authenticated');
