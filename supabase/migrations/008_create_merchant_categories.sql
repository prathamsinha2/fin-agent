-- 008: AI-learned merchant category mappings
create table if not exists public.merchant_categories (
  id uuid default gen_random_uuid() primary key,
  merchant_name text not null,
  normalized_name text not null,
  category text not null,
  confidence decimal(3, 2) default 1.0,
  source text default 'ai' check (source in ('ai', 'user', 'system')),
  usage_count int default 1,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null,
  unique (merchant_name, category)
);

create index if not exists idx_merchant_categories_name on public.merchant_categories(merchant_name);
create index if not exists idx_merchant_categories_normalized on public.merchant_categories(normalized_name);
