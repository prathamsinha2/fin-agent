-- 004: Email receipts — parsed from Gmail
create table if not exists public.email_receipts (
  id uuid default gen_random_uuid() primary key,
  user_id uuid not null references public.users(id) on delete cascade,
  gmail_message_id text unique not null,
  from_address text not null,
  subject text not null,
  received_at timestamptz not null,
  merchant text,
  amount decimal(12, 2),
  currency text default 'USD',
  parsed_data jsonb default '{}',
  transaction_id uuid references public.transactions(id) on delete set null,
  processing_status text default 'pending' check (processing_status in ('pending', 'processed', 'failed', 'skipped')),
  created_at timestamptz default now() not null
);

create index if not exists idx_email_receipts_user_id on public.email_receipts(user_id);
create index if not exists idx_email_receipts_gmail_id on public.email_receipts(gmail_message_id);
create index if not exists idx_email_receipts_status on public.email_receipts(processing_status);
