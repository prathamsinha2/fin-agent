-- Add Gmail sync status tracking columns to users table
alter table public.users
  add column if not exists gmail_sync_status text default 'idle',
  add column if not exists gmail_sync_progress jsonb default '{}',
  add column if not exists gmail_last_synced_at timestamptz;
