# FinTrack - Full Stack Web App Architecture

> AI-powered financial tracker. Scans Gmail receipts to auto-detect all transactions and subscriptions, then analyzes spending patterns and advises on savings.

---

## Tech Stack

### Frontend
- **Framework**: Next.js 15 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS v4 + shadcn/ui
- **State Management**: React hooks + TanStack Query v5
- **Charts**: Recharts
- **Animation**: Framer Motion
- **Forms**: React Hook Form + Zod validation

### Backend
- **API**: Next.js Route Handlers (App Router, serverless)
- **Database**: Supabase (PostgreSQL)
- **Auth**: Clerk (email + Google + GitHub)
- **File Storage**: Supabase Storage (receipt images)
- **AI**: Google Gemini API (`@google/genai`)
- **MCP**: Custom MCP server (TypeScript)
- **AI Agent**: Gemini with function calling + MCP tool execution loop
- **Background Jobs**: Inngest (serverless queue for long tasks)
- **Email**: Resend (transactional emails)

### Infrastructure
- **Hosting**: Vercel
- **Database**: Supabase (free tier -> $25/mo pro)
- **Monitoring**: Sentry (error tracking)
- **Analytics**: PostHog
- **CI/CD**: GitHub Actions + Vercel auto-deploy

---

## Project Structure

```
fintrack/
├── src/
│   ├── app/                          # Next.js App Router
│   │   ├── layout.tsx                # Root layout (Clerk provider, QueryClient)
│   │   ├── page.tsx                  # Landing page
│   │   ├── sign-in/[[...sign-in]]/
│   │   │   └── page.tsx              # Clerk sign-in page
│   │   ├── sign-up/[[...sign-up]]/
│   │   │   └── page.tsx              # Clerk sign-up page
│   │   ├── dashboard/
│   │   │   ├── layout.tsx            # Dashboard layout (sidebar, header)
│   │   │   ├── page.tsx              # Main dashboard (overview)
│   │   │   ├── transactions/
│   │   │   │   ├── page.tsx          # All transactions list
│   │   │   │   ├── [id]/
│   │   │   │   │   └── page.tsx      # Single transaction detail
│   │   │   │   └── new/
│   │   │   │       └── page.tsx      # Add transaction manually
│   │   │   ├── subscriptions/
│   │   │   │   ├── page.tsx          # Detected recurring subscriptions
│   │   │   │   └── [id]/
│   │   │   │       └── page.tsx      # Subscription detail + history
│   │   │   ├── analytics/
│   │   │   │   └── page.tsx          # Charts, spending breakdown, trends
│   │   │   ├── ai-chat/
│   │   │   │   └── page.tsx          # AI financial assistant
│   │   │   ├── settings/
│   │   │   │   └── page.tsx          # Preferences, budget, Gmail connection
│   │   │   └── onboarding/
│   │   │       └── page.tsx          # First-time setup wizard
│   │   └── api/
│   │       ├── transactions/
│   │       │   ├── route.ts          # GET (list + filter), POST (create)
│   │       │   └── [id]/
│   │       │       └── route.ts      # GET, PATCH, DELETE
│   │       ├── subscriptions/
│   │       │   ├── route.ts          # GET detected subscriptions
│   │       │   └── [id]/
│   │       │       └── route.ts      # GET, PATCH (update status)
│   │       ├── analytics/
│   │       │   ├── overview/
│   │       │   │   └── route.ts      # GET spending overview
│   │       │   ├── category/
│   │       │   │   └── route.ts      # GET category breakdown
│   │       │   └── trends/
│   │       │       └── route.ts      # GET month-over-month trends
│   │       ├── ai/
│   │       │   ├── chat/
│   │       │   │   └── route.ts      # POST agent chat (streaming + tool calls)
│   │       │   └── analyze/
│   │       │       └── route.ts      # POST trigger full analysis
│   │       ├── gmail/
│   │       │   ├── connect/
│   │       │   │   └── route.ts      # GET OAuth redirect
│   │       │   ├── callback/
│   │       │   │   └── route.ts      # GET OAuth callback
│   │       │   └── scan/
│   │       │       └── route.ts      # POST trigger email scan
│   │       ├── preferences/
│   │       │   └── route.ts          # GET, PATCH
│   │       ├── webhooks/
│   │       │   └── clerk/
│   │       │       └── route.ts      # POST Clerk webhook (user sync)
│   │       └── inngest/
│   │           └── route.ts          # Inngest function handler
│   ├── components/
│   │   ├── ui/                       # shadcn/ui primitives
│   │   ├── dashboard/
│   │   │   ├── stat-card.tsx
│   │   │   ├── spending-chart.tsx
│   │   │   ├── category-pie-chart.tsx
│   │   │   ├── monthly-trend-chart.tsx
│   │   │   ├── renewal-list.tsx
│   │   │   └── ai-insight-card.tsx
│   │   ├── transactions/
│   │   │   ├── transaction-card.tsx
│   │   │   ├── transaction-form.tsx
│   │   │   ├── transaction-table.tsx
│   │   │   └── transaction-filters.tsx
│   │   ├── subscriptions/
│   │   │   ├── subscription-card.tsx
│   │   │   └── subscription-table.tsx
│   │   ├── ai/
│   │   │   ├── chat-window.tsx
│   │   │   ├── chat-message.tsx
│   │   │   ├── chat-input.tsx
│   │   │   └── tool-call-display.tsx  # Shows when agent uses a tool
│   │   └── layout/
│   │       ├── sidebar.tsx
│   │       ├── header.tsx
│   │       └── mobile-nav.tsx
│   ├── lib/
│   │   ├── supabase/
│   │   │   ├── client.ts             # Browser Supabase client
│   │   │   ├── server.ts             # Server Supabase client
│   │   │   └── admin.ts              # Service role client (webhooks)
│   │   ├── gemini.ts                 # Gemini AI client singleton
│   │   ├── ai-agent.ts              # Agent orchestrator (tool loop)
│   │   ├── ai-tools.ts              # Tool definitions for Gemini function calling
│   │   ├── ai-tool-handlers.ts      # Tool execution handlers
│   │   ├── inngest.ts                # Inngest client + functions
│   │   └── utils.ts                  # Shared helpers
│   ├── hooks/
│   │   ├── use-transactions.ts       # TanStack Query hooks for transactions
│   │   ├── use-subscriptions.ts      # TanStack Query hooks for subscriptions
│   │   ├── use-analytics.ts          # TanStack Query hooks for analytics
│   │   └── use-ai-chat.ts           # Chat state + streaming + tool call display
│   └── types/
│       ├── transaction.ts
│       ├── subscription.ts
│       ├── analytics.ts
│       └── ai.ts
├── mcp-server/                       # Standalone MCP server
│   ├── src/
│   │   ├── index.ts                  # MCP server entry point
│   │   ├── tools/
│   │   │   ├── scan-gmail.ts
│   │   │   ├── get-transactions.ts
│   │   │   ├── get-subscriptions.ts
│   │   │   ├── analyze-spending.ts
│   │   │   ├── categorize-transaction.ts
│   │   │   ├── detect-subscriptions.ts
│   │   │   └── spending-forecast.ts
│   │   └── lib/
│   │       ├── gemini.ts             # Gemini client for MCP
│   │       ├── supabase.ts           # DB access for MCP
│   │       └── gmail.ts              # Gmail API helpers
│   ├── package.json
│   └── tsconfig.json
├── supabase/
│   └── migrations/
│       ├── 001_create_users.sql
│       ├── 002_create_transactions.sql
│       ├── 003_create_subscriptions.sql
│       ├── 004_create_email_receipts.sql
│       ├── 005_create_analytics.sql
│       ├── 006_create_conversations.sql
│       ├── 007_create_preferences.sql
│       ├── 008_create_merchant_categories.sql
│       └── 009_create_rls_policies.sql
├── .env.local
├── package.json
├── tsconfig.json
└── next.config.ts
```

---

## Database Schema

### Migration 001: Users Table

```sql
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  clerk_id TEXT UNIQUE NOT NULL,
  email TEXT NOT NULL,
  name TEXT,
  avatar_url TEXT,
  gmail_refresh_token TEXT,          -- Encrypted, for Gmail OAuth
  gmail_connected BOOLEAN DEFAULT false,
  last_gmail_scan TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_users_clerk_id ON users(clerk_id);
```

### Migration 002: Transactions Table (Core Entity)

```sql
CREATE TABLE transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,

  -- Core fields
  merchant_name VARCHAR(255) NOT NULL,
  amount DECIMAL(10, 2) NOT NULL,
  currency VARCHAR(3) DEFAULT 'USD',
  transaction_date DATE NOT NULL,
  description TEXT,

  -- Classification (AI-assigned, user can override)
  category VARCHAR(50) CHECK (category IN (
    'food_dining', 'groceries', 'transport', 'entertainment',
    'shopping', 'software', 'subscriptions', 'utilities',
    'health', 'education', 'travel', 'finance', 'housing',
    'personal_care', 'gifts', 'income', 'refund', 'other'
  )),
  subcategory TEXT,                   -- e.g. "coffee", "uber", "netflix"

  -- Type
  type VARCHAR(20) DEFAULT 'expense' CHECK (type IN ('expense', 'income', 'refund', 'transfer')),
  is_recurring BOOLEAN DEFAULT false, -- Flagged by AI detection

  -- Source
  source VARCHAR(20) DEFAULT 'gmail' CHECK (source IN ('gmail', 'manual')),
  email_receipt_id UUID,              -- Links back to the parsed email

  -- AI metadata
  ai_confidence DECIMAL(3, 2) CHECK (ai_confidence BETWEEN 0 AND 1),
  ai_tags TEXT[],                     -- AI-generated tags: ["impulse", "essential", "luxury"]

  -- Subscription link (NULL for one-time purchases)
  subscription_id UUID,               -- FK added after subscriptions table

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_transactions_user ON transactions(user_id);
CREATE INDEX idx_transactions_date ON transactions(user_id, transaction_date DESC);
CREATE INDEX idx_transactions_category ON transactions(user_id, category);
CREATE INDEX idx_transactions_recurring ON transactions(user_id, is_recurring) WHERE is_recurring = true;
CREATE INDEX idx_transactions_merchant ON transactions(user_id, merchant_name);
CREATE INDEX idx_transactions_type ON transactions(user_id, type);
```

### Migration 003: Subscriptions Table (Derived from Recurring Transactions)

```sql
CREATE TABLE subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,

  -- Basic info
  name VARCHAR(255) NOT NULL,         -- Merchant name (normalized)
  logo_url TEXT,
  website_url TEXT,

  -- Pricing (latest detected)
  price DECIMAL(10, 2) NOT NULL,
  currency VARCHAR(3) DEFAULT 'USD',
  billing_cycle VARCHAR(20) NOT NULL CHECK (billing_cycle IN ('weekly', 'monthly', 'quarterly', 'yearly')),

  -- Dates
  first_seen_date DATE NOT NULL,      -- First transaction detected
  next_billing_date DATE,             -- Predicted next charge
  last_charged_date DATE,             -- Most recent transaction
  cancellation_date DATE,

  -- Classification
  category VARCHAR(50),
  is_active BOOLEAN DEFAULT true,

  -- Usage (user-reported)
  usage_frequency VARCHAR(20) CHECK (usage_frequency IN ('daily', 'weekly', 'monthly', 'rarely', 'never')),
  last_used_date DATE,

  -- AI insights
  ai_value_score INTEGER CHECK (ai_value_score BETWEEN 1 AND 10),
  ai_alternatives JSONB DEFAULT '[]',
  ai_notes TEXT,
  total_spent DECIMAL(10, 2) DEFAULT 0, -- Running total from all linked transactions

  -- Detection
  detection_confidence DECIMAL(3, 2),
  transaction_count INTEGER DEFAULT 0, -- Number of linked transactions

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Add FK from transactions to subscriptions
ALTER TABLE transactions
  ADD CONSTRAINT fk_transactions_subscription
  FOREIGN KEY (subscription_id) REFERENCES subscriptions(id) ON DELETE SET NULL;

CREATE INDEX idx_subscriptions_user ON subscriptions(user_id);
CREATE INDEX idx_subscriptions_active ON subscriptions(user_id, is_active);
CREATE INDEX idx_subscriptions_next_billing ON subscriptions(next_billing_date) WHERE is_active = true;
```

### Migration 004: Email Receipts Table

```sql
CREATE TABLE email_receipts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,

  email_id TEXT UNIQUE NOT NULL,       -- Gmail message ID
  subject TEXT,
  from_address TEXT,
  received_date TIMESTAMPTZ,

  -- Extracted data (by Gemini) — we do NOT store email body
  transaction_id UUID REFERENCES transactions(id) ON DELETE SET NULL,
  extracted_merchant TEXT,
  extracted_amount DECIMAL(10, 2),
  extracted_date DATE,
  extracted_category VARCHAR(50),

  -- Processing state
  status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'success', 'failed', 'skipped')),
  ai_confidence DECIMAL(3, 2) CHECK (ai_confidence BETWEEN 0 AND 1),
  error_message TEXT,

  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_receipts_user ON email_receipts(user_id);
CREATE INDEX idx_receipts_status ON email_receipts(status) WHERE status = 'pending';
```

### Migration 005: Spending Analytics (Cached)

```sql
CREATE TABLE spending_analytics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  period_type VARCHAR(20) NOT NULL CHECK (period_type IN ('weekly', 'monthly', 'yearly')),
  period_start DATE NOT NULL,
  period_end DATE NOT NULL,

  -- Totals
  total_spent DECIMAL(10, 2) NOT NULL DEFAULT 0,
  total_income DECIMAL(10, 2) NOT NULL DEFAULT 0,
  net DECIMAL(10, 2) NOT NULL DEFAULT 0,
  transaction_count INTEGER NOT NULL DEFAULT 0,

  -- Breakdowns
  category_breakdown JSONB NOT NULL DEFAULT '{}',     -- { "food_dining": 245.50, ... }
  merchant_breakdown JSONB NOT NULL DEFAULT '{}',     -- { "Amazon": 189.00, ... }
  recurring_total DECIMAL(10, 2) DEFAULT 0,           -- Total subscription spend
  one_time_total DECIMAL(10, 2) DEFAULT 0,            -- Total one-off spend

  -- Comparison
  prev_period_total DECIMAL(10, 2),                   -- For trend calculation
  change_pct DECIMAL(5, 2),                           -- % change from previous period

  created_at TIMESTAMPTZ DEFAULT NOW(),

  UNIQUE(user_id, period_type, period_start)
);

CREATE INDEX idx_analytics_user_period ON spending_analytics(user_id, period_type, period_start DESC);
```

### Migration 006: AI Conversations

```sql
CREATE TABLE ai_conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,

  role VARCHAR(20) NOT NULL CHECK (role IN ('user', 'assistant', 'tool_call', 'tool_result')),
  content TEXT NOT NULL,
  tool_name TEXT,                     -- Which tool was called (for tool_call/tool_result)
  context JSONB,                      -- Transaction/subscription IDs referenced

  session_id UUID NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_conversations_session ON ai_conversations(session_id, created_at);
CREATE INDEX idx_conversations_user ON ai_conversations(user_id, created_at DESC);
```

### Migration 007: User Preferences

```sql
CREATE TABLE user_preferences (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,

  -- Notifications
  email_notifications BOOLEAN DEFAULT true,
  renewal_reminder_days INTEGER DEFAULT 3 CHECK (renewal_reminder_days BETWEEN 1 AND 30),
  weekly_summary BOOLEAN DEFAULT true,

  -- Budget
  monthly_budget DECIMAL(10, 2),
  budget_alert_threshold INTEGER DEFAULT 80 CHECK (budget_alert_threshold BETWEEN 50 AND 100),
  category_budgets JSONB DEFAULT '{}', -- { "food_dining": 500, "entertainment": 200 }

  -- AI settings
  ai_analysis_frequency VARCHAR(20) DEFAULT 'weekly' CHECK (ai_analysis_frequency IN ('daily', 'weekly', 'monthly', 'off')),
  auto_scan_gmail BOOLEAN DEFAULT true,
  scan_frequency VARCHAR(20) DEFAULT 'daily' CHECK (scan_frequency IN ('hourly', 'daily', 'weekly', 'manual')),

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

### Migration 008: Merchant Categories (Learning Memory)

```sql
CREATE TABLE merchant_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,

  merchant_name_normalized TEXT NOT NULL, -- Lowercase, trimmed
  category VARCHAR(50) NOT NULL,
  subcategory TEXT,

  source VARCHAR(20) DEFAULT 'ai' CHECK (source IN ('ai', 'user')),
  usage_count INTEGER DEFAULT 1,

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  UNIQUE(user_id, merchant_name_normalized)
);

CREATE INDEX idx_merchant_cat_user ON merchant_categories(user_id, merchant_name_normalized);
```

### Migration 009: Row Level Security

```sql
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE email_receipts ENABLE ROW LEVEL SECURITY;
ALTER TABLE spending_analytics ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE merchant_categories ENABLE ROW LEVEL SECURITY;

-- Helper function to get internal user_id from Clerk JWT
CREATE OR REPLACE FUNCTION get_user_id() RETURNS UUID AS $$
  SELECT id FROM users WHERE clerk_id = auth.jwt() ->> 'sub'
$$ LANGUAGE sql SECURITY DEFINER STABLE;

CREATE POLICY "users_own_data" ON users
  FOR ALL USING (clerk_id = auth.jwt() ->> 'sub');

CREATE POLICY "transactions_own_data" ON transactions
  FOR ALL USING (user_id = get_user_id());

CREATE POLICY "subs_own_data" ON subscriptions
  FOR ALL USING (user_id = get_user_id());

CREATE POLICY "receipts_own_data" ON email_receipts
  FOR ALL USING (user_id = get_user_id());

CREATE POLICY "analytics_own_data" ON spending_analytics
  FOR ALL USING (user_id = get_user_id());

CREATE POLICY "conversations_own_data" ON ai_conversations
  FOR ALL USING (user_id = get_user_id());

CREATE POLICY "preferences_own_data" ON user_preferences
  FOR ALL USING (user_id = get_user_id());

CREATE POLICY "merchant_cat_own_data" ON merchant_categories
  FOR ALL USING (user_id = get_user_id());
```

---

## Frontend Architecture

### Root Layout (`src/app/layout.tsx`)

```tsx
import { ClerkProvider } from '@clerk/nextjs';
import { QueryProvider } from '@/components/providers/query-provider';

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <ClerkProvider>
      <QueryProvider>
        <html lang="en">
          <body>{children}</body>
        </html>
      </QueryProvider>
    </ClerkProvider>
  );
}
```

### Dashboard Layout (`src/app/dashboard/layout.tsx`)

```tsx
import { auth } from '@clerk/nextjs/server';
import { redirect } from 'next/navigation';
import { Sidebar } from '@/components/layout/sidebar';
import { Header } from '@/components/layout/header';

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { userId } = await auth();
  if (!userId) redirect('/sign-in');

  return (
    <div className="flex h-screen">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header />
        <main className="flex-1 overflow-y-auto p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
```

### Key Pages

**Dashboard Overview** (`src/app/dashboard/page.tsx`)
- StatCards: Total spent this month, income, net, subscription total
- SpendingChart: Daily/weekly spending bar chart
- CategoryPieChart: Breakdown by category
- MonthlyTrendChart: Month-over-month comparison
- RenewalList: Upcoming subscription charges
- AIInsightCard: Latest AI-generated insight

**Transactions** (`src/app/dashboard/transactions/page.tsx`)
- Full transaction table with filters (date range, category, type, merchant)
- Search bar (by merchant name)
- Sort by date, amount, category
- Inline category editing (user can override AI classification)
- "Add manually" button

**Subscriptions** (`src/app/dashboard/subscriptions/page.tsx`)
- Auto-detected recurring charges (grouped from transactions)
- Shows: name, price, cycle, last charged, next predicted, AI value score
- Usage frequency selector (user reports how often they use it)
- AI alternatives suggestions inline

**AI Chat** (`src/app/dashboard/ai-chat/page.tsx`)
- Streaming chat with the AI agent
- Shows tool call indicators ("Analyzing your spending..." / "Scanning transactions...")
- Suggested prompts: "Where is my money going?", "What subscriptions am I wasting?", "Compare this month vs last month"
- Referenced transactions/subscriptions shown as inline cards

### TanStack Query Hooks

```tsx
// src/hooks/use-transactions.ts
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

export function useTransactions(filters?: TransactionFilters) {
  return useQuery({
    queryKey: ['transactions', filters],
    queryFn: () => {
      const params = new URLSearchParams();
      if (filters?.category) params.set('category', filters.category);
      if (filters?.startDate) params.set('start', filters.startDate);
      if (filters?.endDate) params.set('end', filters.endDate);
      if (filters?.type) params.set('type', filters.type);
      if (filters?.merchant) params.set('merchant', filters.merchant);
      return fetch(`/api/transactions?${params}`).then(r => r.json());
    },
  });
}

export function useCreateTransaction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateTransactionInput) =>
      fetch('/api/transactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      }).then(r => r.json()),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['transactions'] });
      qc.invalidateQueries({ queryKey: ['analytics'] });
    },
  });
}

export function useUpdateTransaction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Transaction> }) =>
      fetch(`/api/transactions/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      }).then(r => r.json()),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['transactions'] });
      qc.invalidateQueries({ queryKey: ['analytics'] });
    },
  });
}
```

### AI Chat Hook (with Tool Call Display)

```tsx
// src/hooks/use-ai-chat.ts
import { useState, useCallback } from 'react';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  toolCalls?: { name: string; status: 'running' | 'done' }[];
}

export function useAIChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);

  const sendMessage = useCallback(async (content: string) => {
    setMessages(prev => [...prev, { role: 'user', content }]);
    setIsStreaming(true);

    const res = await fetch('/api/ai/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: content, history: messages }),
    });

    const reader = res.body!.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    setMessages(prev => [...prev, { role: 'assistant', content: '', toolCalls: [] }]);

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      // Parse SSE events
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';

      for (const line of lines) {
        if (!line.startsWith('data: ')) continue;
        const data = JSON.parse(line.slice(6));

        setMessages(prev => {
          const updated = [...prev];
          const last = { ...updated[updated.length - 1] };

          if (data.type === 'text') {
            last.content += data.text;
          } else if (data.type === 'tool_call') {
            last.toolCalls = [...(last.toolCalls ?? []), { name: data.tool, status: 'running' }];
          } else if (data.type === 'tool_result') {
            last.toolCalls = last.toolCalls?.map(tc =>
              tc.name === data.tool ? { ...tc, status: 'done' as const } : tc
            );
          }

          updated[updated.length - 1] = last;
          return updated;
        });
      }
    }

    setIsStreaming(false);
  }, [messages]);

  return { messages, sendMessage, isStreaming };
}
```

---

## Backend Architecture

### Gemini Client (`src/lib/gemini.ts`)

```typescript
import { GoogleGenAI } from '@google/genai';

export const genAI = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
export const GEMINI_MODEL = 'gemini-2.5-flash';
```

### Supabase Clients (`src/lib/supabase/server.ts`)

```typescript
import { createClient } from '@supabase/supabase-js';
import { auth } from '@clerk/nextjs/server';

export async function createServerClient() {
  const { getToken } = await auth();
  const token = await getToken({ template: 'supabase' });
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { global: { headers: { Authorization: `Bearer ${token}` } } }
  );
}

export function createAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );
}
```

### API Routes

**Transactions CRUD** (`src/app/api/transactions/route.ts`)

```typescript
import { auth } from '@clerk/nextjs/server';
import { createServerClient } from '@/lib/supabase/server';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(req: NextRequest) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const supabase = await createServerClient();
  const params = req.nextUrl.searchParams;

  let query = supabase
    .from('transactions')
    .select('*, subscription:subscriptions(name, billing_cycle)')
    .order('transaction_date', { ascending: false });

  // Filters
  if (params.get('category')) query = query.eq('category', params.get('category'));
  if (params.get('type')) query = query.eq('type', params.get('type'));
  if (params.get('merchant')) query = query.ilike('merchant_name', `%${params.get('merchant')}%`);
  if (params.get('start')) query = query.gte('transaction_date', params.get('start'));
  if (params.get('end')) query = query.lte('transaction_date', params.get('end'));

  // Pagination
  const page = parseInt(params.get('page') ?? '1');
  const limit = parseInt(params.get('limit') ?? '50');
  query = query.range((page - 1) * limit, page * limit - 1);

  const { data, error, count } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ data, total: count, page, limit });
}

export async function POST(req: Request) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await req.json();
  const supabase = await createServerClient();

  const { data: user } = await supabase
    .from('users').select('id').eq('clerk_id', userId).single();

  const { data, error } = await supabase
    .from('transactions')
    .insert({ ...body, user_id: user!.id, source: 'manual' })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data, { status: 201 });
}
```

**Clerk Webhook — User Sync** (`src/app/api/webhooks/clerk/route.ts`)

```typescript
import { Webhook } from 'svix';
import { createAdminClient } from '@/lib/supabase/server';

export async function POST(req: Request) {
  const payload = await req.text();
  const headers = Object.fromEntries(req.headers);

  const wh = new Webhook(process.env.CLERK_WEBHOOK_SECRET!);
  const event = wh.verify(payload, headers) as any;

  const supabase = createAdminClient();

  if (event.type === 'user.created') {
    await supabase.from('users').insert({
      clerk_id: event.data.id,
      email: event.data.email_addresses[0].email_address,
      name: `${event.data.first_name ?? ''} ${event.data.last_name ?? ''}`.trim(),
      avatar_url: event.data.image_url,
    });
  }

  if (event.type === 'user.deleted') {
    await supabase.from('users').delete().eq('clerk_id', event.data.id);
  }

  return new Response('OK', { status: 200 });
}
```

---

## AI Agent Architecture

The AI agent is the core differentiator. It's not just a chatbot — it's an autonomous agent that decides which tools to call based on the user's question, executes them, and synthesizes results.

### How It Works

```
User Message
    │
    ▼
┌─────────────────────────────────┐
│  Gemini 2.5 Flash               │
│  (with function calling)        │
│                                 │
│  System prompt includes:        │
│  - User's financial context     │
│  - Available tools              │
│  - Conversation history         │
├─────────────────────────────────┤
│  Decision: respond directly     │
│  OR call tool(s)                │
└──────────┬──────────────────────┘
           │
    ┌──────┴──────┐
    │             │
    ▼             ▼
 Respond     Call Tool
    │             │
    │             ▼
    │      ┌──────────────┐
    │      │ Execute Tool  │
    │      │ (DB query,    │
    │      │  AI analysis) │
    │      └──────┬───────┘
    │             │
    │             ▼
    │      Feed result back
    │      to Gemini
    │             │
    │             ▼
    │      Gemini decides:
    │      call another tool
    │      OR respond
    │             │
    └──────┬──────┘
           │
           ▼
    Stream response
    back to user
```

### Tool Definitions (`src/lib/ai-tools.ts`)

```typescript
// These are Gemini function declarations — they tell the model what tools are available

export const agentTools = [
  {
    name: 'get_transactions',
    description: 'Fetch user transactions with optional filters. Use this to answer questions about specific purchases, spending in a category, or transactions in a date range.',
    parameters: {
      type: 'object',
      properties: {
        category: { type: 'string', description: 'Filter by category (e.g. food_dining, shopping, subscriptions)' },
        merchant: { type: 'string', description: 'Filter by merchant name (partial match)' },
        start_date: { type: 'string', description: 'Start date (YYYY-MM-DD)' },
        end_date: { type: 'string', description: 'End date (YYYY-MM-DD)' },
        type: { type: 'string', enum: ['expense', 'income', 'refund'], description: 'Transaction type' },
        limit: { type: 'number', description: 'Max results (default 50)' },
      },
    },
  },
  {
    name: 'get_subscriptions',
    description: 'Fetch all detected recurring subscriptions. Use this to answer questions about recurring charges, subscription costs, or what services the user pays for.',
    parameters: {
      type: 'object',
      properties: {
        active_only: { type: 'boolean', description: 'Only active subscriptions (default true)' },
      },
    },
  },
  {
    name: 'get_spending_summary',
    description: 'Get a spending summary for a time period with category breakdown, totals, and trends. Use this for overview questions like "how much did I spend this month?"',
    parameters: {
      type: 'object',
      properties: {
        period: { type: 'string', enum: ['this_week', 'this_month', 'last_month', 'this_year', 'custom'] },
        start_date: { type: 'string', description: 'For custom period (YYYY-MM-DD)' },
        end_date: { type: 'string', description: 'For custom period (YYYY-MM-DD)' },
      },
      required: ['period'],
    },
  },
  {
    name: 'compare_periods',
    description: 'Compare spending between two time periods. Use for "how does this month compare to last month?" type questions.',
    parameters: {
      type: 'object',
      properties: {
        period_a: { type: 'string', description: 'First period (YYYY-MM)' },
        period_b: { type: 'string', description: 'Second period (YYYY-MM)' },
      },
      required: ['period_a', 'period_b'],
    },
  },
  {
    name: 'find_savings',
    description: 'Analyze spending to find savings opportunities. Looks at unused subscriptions, duplicate services, cheaper alternatives, and impulse spending patterns.',
    parameters: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'categorize_spending',
    description: 'Get detailed category breakdown with merchant-level detail. Use when the user asks "what am I spending on food?" or "breakdown my entertainment costs".',
    parameters: {
      type: 'object',
      properties: {
        category: { type: 'string', description: 'Specific category to drill into' },
        period: { type: 'string', enum: ['this_month', 'last_month', 'last_3_months'] },
      },
      required: ['category'],
    },
  },
  {
    name: 'predict_upcoming',
    description: 'Predict upcoming charges based on historical transaction patterns. Shows expected subscription charges and estimated recurring expenses for the next 30 days.',
    parameters: {
      type: 'object',
      properties: {
        days_ahead: { type: 'number', description: 'Days to forecast (default 30)' },
      },
    },
  },
];
```

### Tool Handlers (`src/lib/ai-tool-handlers.ts`)

```typescript
import { createAdminClient } from '@/lib/supabase/server';

type ToolHandler = (userId: string, args: Record<string, any>) => Promise<string>;

export const toolHandlers: Record<string, ToolHandler> = {

  async get_transactions(userId, args) {
    const supabase = createAdminClient();
    let query = supabase
      .from('transactions')
      .select('merchant_name, amount, category, transaction_date, type, is_recurring')
      .eq('user_id', userId)
      .order('transaction_date', { ascending: false })
      .limit(args.limit ?? 50);

    if (args.category) query = query.eq('category', args.category);
    if (args.merchant) query = query.ilike('merchant_name', `%${args.merchant}%`);
    if (args.start_date) query = query.gte('transaction_date', args.start_date);
    if (args.end_date) query = query.lte('transaction_date', args.end_date);
    if (args.type) query = query.eq('type', args.type);

    const { data } = await query;
    return JSON.stringify(data);
  },

  async get_subscriptions(userId, args) {
    const supabase = createAdminClient();
    let query = supabase
      .from('subscriptions')
      .select('name, price, billing_cycle, category, is_active, last_charged_date, next_billing_date, usage_frequency, ai_value_score, total_spent, transaction_count')
      .eq('user_id', userId)
      .order('price', { ascending: false });

    if (args.active_only !== false) query = query.eq('is_active', true);

    const { data } = await query;
    return JSON.stringify(data);
  },

  async get_spending_summary(userId, args) {
    const supabase = createAdminClient();
    const now = new Date();
    let start: string, end: string;

    switch (args.period) {
      case 'this_week':
        const weekStart = new Date(now); weekStart.setDate(now.getDate() - now.getDay());
        start = weekStart.toISOString().split('T')[0]; end = now.toISOString().split('T')[0]; break;
      case 'this_month':
        start = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
        end = now.toISOString().split('T')[0]; break;
      case 'last_month':
        const lm = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        start = lm.toISOString().split('T')[0];
        end = new Date(now.getFullYear(), now.getMonth(), 0).toISOString().split('T')[0]; break;
      case 'this_year':
        start = `${now.getFullYear()}-01-01`; end = now.toISOString().split('T')[0]; break;
      default:
        start = args.start_date; end = args.end_date;
    }

    const { data: transactions } = await supabase
      .from('transactions')
      .select('amount, category, type, is_recurring')
      .eq('user_id', userId)
      .gte('transaction_date', start)
      .lte('transaction_date', end);

    const summary = {
      period: { start, end },
      total_expenses: 0,
      total_income: 0,
      recurring_expenses: 0,
      one_time_expenses: 0,
      category_breakdown: {} as Record<string, number>,
      transaction_count: transactions?.length ?? 0,
    };

    for (const t of transactions ?? []) {
      if (t.type === 'income') { summary.total_income += Number(t.amount); continue; }
      if (t.type === 'refund') { summary.total_expenses -= Number(t.amount); continue; }
      summary.total_expenses += Number(t.amount);
      if (t.is_recurring) summary.recurring_expenses += Number(t.amount);
      else summary.one_time_expenses += Number(t.amount);
      const cat = t.category ?? 'other';
      summary.category_breakdown[cat] = (summary.category_breakdown[cat] ?? 0) + Number(t.amount);
    }

    return JSON.stringify(summary);
  },

  async compare_periods(userId, args) {
    const supabase = createAdminClient();

    async function getPeriodData(yearMonth: string) {
      const [year, month] = yearMonth.split('-').map(Number);
      const start = `${yearMonth}-01`;
      const end = new Date(year, month, 0).toISOString().split('T')[0];
      const { data } = await supabase
        .from('transactions')
        .select('amount, category, type')
        .eq('user_id', userId)
        .gte('transaction_date', start)
        .lte('transaction_date', end);
      return { period: yearMonth, transactions: data ?? [] };
    }

    const [a, b] = await Promise.all([getPeriodData(args.period_a), getPeriodData(args.period_b)]);

    function summarize(txs: any[]) {
      const total = txs.filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0);
      const cats: Record<string, number> = {};
      txs.filter(t => t.type === 'expense').forEach(t => {
        cats[t.category ?? 'other'] = (cats[t.category ?? 'other'] ?? 0) + Number(t.amount);
      });
      return { total, categories: cats, count: txs.length };
    }

    const summaryA = summarize(a.transactions);
    const summaryB = summarize(b.transactions);
    const diff = summaryA.total - summaryB.total;
    const pctChange = summaryB.total > 0 ? ((diff / summaryB.total) * 100).toFixed(1) : 'N/A';

    return JSON.stringify({
      period_a: { ...summaryA, period: args.period_a },
      period_b: { ...summaryB, period: args.period_b },
      difference: diff,
      pct_change: pctChange,
    });
  },

  async find_savings(userId) {
    const supabase = createAdminClient();

    const { data: subs } = await supabase
      .from('subscriptions')
      .select('name, price, billing_cycle, usage_frequency, last_charged_date, ai_value_score')
      .eq('user_id', userId)
      .eq('is_active', true);

    const { data: recentTxs } = await supabase
      .from('transactions')
      .select('merchant_name, amount, category, transaction_date')
      .eq('user_id', userId)
      .eq('type', 'expense')
      .gte('transaction_date', new Date(Date.now() - 90 * 86400000).toISOString().split('T')[0])
      .order('amount', { ascending: false })
      .limit(100);

    return JSON.stringify({
      subscriptions: subs,
      top_expenses_90_days: recentTxs,
      analysis_hint: 'Look for: unused subscriptions (rarely/never used), duplicate services, high single purchases, and recurring non-subscription charges',
    });
  },

  async categorize_spending(userId, args) {
    const supabase = createAdminClient();
    const now = new Date();
    let start: string;

    switch (args.period ?? 'this_month') {
      case 'last_month':
        start = new Date(now.getFullYear(), now.getMonth() - 1, 1).toISOString().split('T')[0]; break;
      case 'last_3_months':
        start = new Date(now.getFullYear(), now.getMonth() - 3, 1).toISOString().split('T')[0]; break;
      default:
        start = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
    }

    const { data } = await supabase
      .from('transactions')
      .select('merchant_name, amount, transaction_date, subcategory')
      .eq('user_id', userId)
      .eq('category', args.category)
      .gte('transaction_date', start)
      .order('amount', { ascending: false });

    const merchantTotals: Record<string, { total: number; count: number }> = {};
    for (const t of data ?? []) {
      const m = t.merchant_name;
      merchantTotals[m] = merchantTotals[m] ?? { total: 0, count: 0 };
      merchantTotals[m].total += Number(t.amount);
      merchantTotals[m].count++;
    }

    return JSON.stringify({
      category: args.category,
      period_start: start,
      total: (data ?? []).reduce((s, t) => s + Number(t.amount), 0),
      transaction_count: data?.length ?? 0,
      by_merchant: merchantTotals,
      transactions: data,
    });
  },

  async predict_upcoming(userId, args) {
    const supabase = createAdminClient();
    const daysAhead = args.days_ahead ?? 30;

    const futureDate = new Date(Date.now() + daysAhead * 86400000).toISOString().split('T')[0];
    const today = new Date().toISOString().split('T')[0];

    const { data: subs } = await supabase
      .from('subscriptions')
      .select('name, price, billing_cycle, next_billing_date')
      .eq('user_id', userId)
      .eq('is_active', true)
      .gte('next_billing_date', today)
      .lte('next_billing_date', futureDate)
      .order('next_billing_date');

    const totalUpcoming = (subs ?? []).reduce((s, sub) => s + Number(sub.price), 0);

    return JSON.stringify({
      days_ahead: daysAhead,
      upcoming_subscriptions: subs,
      total_predicted: totalUpcoming,
    });
  },
};
```

### Agent Orchestrator (`src/lib/ai-agent.ts`)

This is the core loop. It sends the user's message to Gemini with tool declarations, handles function calls, feeds results back, and repeats until Gemini responds with text.

```typescript
import { genAI, GEMINI_MODEL } from '@/lib/gemini';
import { agentTools } from '@/lib/ai-tools';
import { toolHandlers } from '@/lib/ai-tool-handlers';

const MAX_TOOL_ROUNDS = 5;

interface AgentMessage {
  role: 'user' | 'model';
  parts: any[];
}

interface StreamEvent {
  type: 'text' | 'tool_call' | 'tool_result';
  text?: string;
  tool?: string;
}

export async function* runAgent(
  userId: string,
  message: string,
  history: AgentMessage[],
  financialContext: string,
): AsyncGenerator<StreamEvent> {
  const systemPrompt = `You are FinTrack AI, an intelligent financial assistant.

You have access to the user's complete transaction history from their Gmail receipts. Use the available tools to look up real data before answering — never guess or make up numbers.

${financialContext}

Guidelines:
- Always use tools to fetch data before answering financial questions
- Be specific: use exact dollar amounts, dates, merchant names
- When comparing periods, use the compare_periods tool
- For savings advice, use find_savings then analyze the results
- Keep responses concise and actionable
- If the user asks about something you don't have data for, say so honestly`;

  const contents: AgentMessage[] = [
    { role: 'user', parts: [{ text: systemPrompt }] },
    { role: 'model', parts: [{ text: 'I have access to your financial data. How can I help?' }] },
    ...history,
    { role: 'user', parts: [{ text: message }] },
  ];

  for (let round = 0; round < MAX_TOOL_ROUNDS; round++) {
    const response = await genAI.models.generateContent({
      model: GEMINI_MODEL,
      contents,
      tools: [{ functionDeclarations: agentTools }],
    });

    const parts = response.candidates?.[0]?.content?.parts ?? [];

    // Check if model wants to call tools
    const functionCalls = parts.filter((p: any) => p.functionCall);

    if (functionCalls.length === 0) {
      // No tool calls — stream the text response
      const text = parts.map((p: any) => p.text).filter(Boolean).join('');
      yield { type: 'text', text };
      return;
    }

    // Execute tool calls
    const toolResultParts: any[] = [];

    for (const part of functionCalls) {
      const { name, args } = part.functionCall;
      yield { type: 'tool_call', tool: name };

      const handler = toolHandlers[name];
      if (!handler) {
        toolResultParts.push({
          functionResponse: { name, response: { error: `Unknown tool: ${name}` } },
        });
        continue;
      }

      const result = await handler(userId, args);
      yield { type: 'tool_result', tool: name };

      toolResultParts.push({
        functionResponse: { name, response: { result } },
      });
    }

    // Add model's response and tool results to conversation
    contents.push({ role: 'model', parts });
    contents.push({ role: 'user', parts: toolResultParts });
  }

  yield { type: 'text', text: 'I reached the maximum number of tool calls. Please try a more specific question.' };
}
```

### AI Chat API Route (`src/app/api/ai/chat/route.ts`)

```typescript
import { auth } from '@clerk/nextjs/server';
import { createServerClient } from '@/lib/supabase/server';
import { runAgent } from '@/lib/ai-agent';

export async function POST(req: Request) {
  const { userId: clerkId } = await auth();
  if (!clerkId) return new Response('Unauthorized', { status: 401 });

  const { message, history } = await req.json();
  const supabase = await createServerClient();

  // Get internal user ID
  const { data: user } = await supabase
    .from('users').select('id').eq('clerk_id', clerkId).single();

  // Build lightweight financial context (no tool call needed for this)
  const { data: prefs } = await supabase
    .from('user_preferences').select('monthly_budget, category_budgets').eq('user_id', user!.id).single();

  const financialContext = prefs?.monthly_budget
    ? `User's monthly budget: $${prefs.monthly_budget}. Category budgets: ${JSON.stringify(prefs.category_budgets)}`
    : 'User has not set a budget yet.';

  // Run agent and stream results via SSE
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const events = runAgent(user!.id, message, history ?? [], financialContext);

      for await (const event of events) {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`));
      }

      controller.enqueue(encoder.encode('data: [DONE]\n\n'));
      controller.close();
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
    },
  });
}
```

---

## MCP Server Architecture

The MCP server is a standalone process that exposes the same financial tools for external AI clients (Claude Desktop, Cursor, etc.) to use.

### Entry Point (`mcp-server/src/index.ts`)

```typescript
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { registerTools } from './tools';

const server = new McpServer({
  name: 'fintrack-mcp',
  version: '1.0.0',
});

registerTools(server);

const transport = new StdioServerTransport();
await server.connect(transport);
```

### MCP Tools

**Tool 1: scan_gmail** — Scans Gmail for ALL receipt/transaction emails

```typescript
// mcp-server/src/tools/scan-gmail.ts
server.tool(
  'scan_gmail',
  'Scan Gmail for transaction receipts (purchases, subscriptions, refunds) and extract financial data.',
  {
    user_id: z.string(),
    days_back: z.number().optional().default(90),
  },
  async ({ user_id, days_back }) => {
    const emails = await fetchGmailReceipts(user_id, days_back);

    const results = [];
    for (const email of emails) {
      const response = await genAI.models.generateContent({
        model: GEMINI_MODEL,
        contents: `Extract transaction info from this email receipt.

Subject: ${email.subject}
From: ${email.from}
Snippet: ${email.snippet}

Return JSON:
{
  "is_transaction": boolean,
  "merchant_name": string | null,
  "amount": number | null,
  "currency": "USD",
  "transaction_date": "YYYY-MM-DD" | null,
  "type": "expense" | "income" | "refund",
  "category": "food_dining" | "groceries" | "transport" | "entertainment" | "shopping" | "software" | "subscriptions" | "utilities" | "health" | "education" | "travel" | "other",
  "is_recurring": boolean,
  "confidence": 0.0 to 1.0
}`,
        generationConfig: { responseMimeType: 'application/json' },
      });

      const parsed = JSON.parse(response.text ?? '{}');
      if (parsed.is_transaction && parsed.confidence > 0.6) {
        results.push({ ...parsed, email_id: email.id });
      }
    }

    // Save to DB
    for (const result of results) {
      await supabase.from('transactions').insert({
        user_id,
        merchant_name: result.merchant_name,
        amount: result.amount,
        currency: result.currency,
        transaction_date: result.transaction_date,
        type: result.type,
        category: result.category,
        is_recurring: result.is_recurring,
        source: 'gmail',
        ai_confidence: result.confidence,
      });
    }

    return {
      content: [{ type: 'text', text: `Extracted ${results.length} transactions from ${emails.length} emails.` }],
    };
  }
);
```

**Tool 2: detect_subscriptions** — Groups recurring transactions into subscriptions

```typescript
// mcp-server/src/tools/detect-subscriptions.ts
server.tool(
  'detect_subscriptions',
  'Analyze transaction history to detect recurring subscription charges.',
  { user_id: z.string() },
  async ({ user_id }) => {
    // Find transactions that repeat from the same merchant
    const { data: recurring } = await supabase.rpc('detect_recurring_merchants', { uid: user_id });
    // This is a PostgreSQL function that groups by merchant_name,
    // counts occurrences, and detects regular intervals

    const detected = [];
    for (const merchant of recurring ?? []) {
      // Check if subscription already exists
      const { data: existing } = await supabase
        .from('subscriptions')
        .select('id')
        .eq('user_id', user_id)
        .eq('name', merchant.merchant_name)
        .single();

      if (existing) continue;

      const { data: sub } = await supabase.from('subscriptions').insert({
        user_id,
        name: merchant.merchant_name,
        price: merchant.avg_amount,
        billing_cycle: merchant.detected_cycle, // weekly, monthly, yearly
        first_seen_date: merchant.first_date,
        last_charged_date: merchant.last_date,
        next_billing_date: merchant.predicted_next,
        category: merchant.category,
        detection_confidence: merchant.confidence,
        transaction_count: merchant.count,
        total_spent: merchant.total_spent,
      }).select().single();

      // Link transactions to this subscription
      await supabase
        .from('transactions')
        .update({ subscription_id: sub!.id, is_recurring: true })
        .eq('user_id', user_id)
        .eq('merchant_name', merchant.merchant_name);

      detected.push(sub);
    }

    return {
      content: [{ type: 'text', text: `Detected ${detected.length} new subscriptions:\n${JSON.stringify(detected, null, 2)}` }],
    };
  }
);
```

**Tool 3: get_transactions** — Query transactions with filters

```typescript
server.tool(
  'get_transactions',
  'Fetch user transactions with optional filters by date, category, merchant, or type.',
  {
    user_id: z.string(),
    category: z.string().optional(),
    merchant: z.string().optional(),
    start_date: z.string().optional(),
    end_date: z.string().optional(),
    type: z.enum(['expense', 'income', 'refund']).optional(),
    limit: z.number().optional().default(50),
  },
  async (args) => {
    let query = supabase
      .from('transactions')
      .select('merchant_name, amount, category, transaction_date, type, is_recurring')
      .eq('user_id', args.user_id)
      .order('transaction_date', { ascending: false })
      .limit(args.limit);

    if (args.category) query = query.eq('category', args.category);
    if (args.merchant) query = query.ilike('merchant_name', `%${args.merchant}%`);
    if (args.start_date) query = query.gte('transaction_date', args.start_date);
    if (args.end_date) query = query.lte('transaction_date', args.end_date);
    if (args.type) query = query.eq('type', args.type);

    const { data } = await query;
    return { content: [{ type: 'text', text: JSON.stringify(data, null, 2) }] };
  }
);
```

**Tool 4: analyze_spending** — AI-powered spending analysis

```typescript
server.tool(
  'analyze_spending',
  'Run a comprehensive AI analysis of spending patterns, find savings, and provide recommendations.',
  { user_id: z.string() },
  async ({ user_id }) => {
    const { data: transactions } = await supabase
      .from('transactions')
      .select('merchant_name, amount, category, type, is_recurring, transaction_date')
      .eq('user_id', user_id)
      .gte('transaction_date', new Date(Date.now() - 90 * 86400000).toISOString().split('T')[0]);

    const { data: subs } = await supabase
      .from('subscriptions')
      .select('name, price, billing_cycle, usage_frequency, ai_value_score')
      .eq('user_id', user_id)
      .eq('is_active', true);

    const response = await genAI.models.generateContent({
      model: GEMINI_MODEL,
      contents: `Analyze this user's financial data from the last 90 days.

Transactions (${transactions?.length} total):
${JSON.stringify(transactions, null, 2)}

Active subscriptions:
${JSON.stringify(subs, null, 2)}

Provide:
1. Total monthly spending and trend
2. Top spending categories with amounts
3. Top 5 merchants by spend
4. Subscriptions that may be wasteful
5. Specific savings opportunities with dollar amounts
6. Spending patterns (e.g. weekend vs weekday, impulse purchases)
7. One key actionable recommendation

Be specific with real numbers from the data.`,
    });

    return { content: [{ type: 'text', text: response.text ?? 'No analysis generated.' }] };
  }
);
```

**Tool 5: spending_forecast** — Predict future spending

```typescript
server.tool(
  'spending_forecast',
  'Forecast spending for the upcoming period based on historical patterns.',
  {
    user_id: z.string(),
    days_ahead: z.number().optional().default(30),
  },
  async ({ user_id, days_ahead }) => {
    const { data: subs } = await supabase
      .from('subscriptions')
      .select('name, price, next_billing_date, billing_cycle')
      .eq('user_id', user_id)
      .eq('is_active', true);

    // Get last 3 months average for non-subscription spend
    const { data: recentTxs } = await supabase
      .from('transactions')
      .select('amount, category, type, is_recurring')
      .eq('user_id', user_id)
      .eq('type', 'expense')
      .gte('transaction_date', new Date(Date.now() - 90 * 86400000).toISOString().split('T')[0]);

    const nonRecurringTotal = (recentTxs ?? [])
      .filter(t => !t.is_recurring)
      .reduce((s, t) => s + Number(t.amount), 0);
    const avgMonthlyNonRecurring = nonRecurringTotal / 3;

    const upcomingSubs = (subs ?? []).filter(s => {
      if (!s.next_billing_date) return false;
      const next = new Date(s.next_billing_date);
      return next <= new Date(Date.now() + days_ahead * 86400000);
    });

    const recurringTotal = upcomingSubs.reduce((s, sub) => s + Number(sub.price), 0);

    return {
      content: [{ type: 'text', text: JSON.stringify({
        forecast_days: days_ahead,
        predicted_subscription_charges: upcomingSubs.map(s => ({ name: s.name, amount: s.price, date: s.next_billing_date })),
        subscription_total: recurringTotal,
        estimated_variable_spend: Math.round(avgMonthlyNonRecurring * (days_ahead / 30) * 100) / 100,
        estimated_total: Math.round((recurringTotal + avgMonthlyNonRecurring * (days_ahead / 30)) * 100) / 100,
      }, null, 2) }],
    };
  }
);
```

### Tool Registration

```typescript
// mcp-server/src/tools/index.ts
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

export function registerTools(server: McpServer) {
  registerScanGmail(server);
  registerDetectSubscriptions(server);
  registerGetTransactions(server);
  registerGetSubscriptions(server);
  registerAnalyzeSpending(server);
  registerCategorizeSpending(server);
  registerSpendingForecast(server);
}
```

---

## Background Jobs (Inngest)

```typescript
// src/lib/inngest.ts
import { Inngest } from 'inngest';

export const inngest = new Inngest({ id: 'fintrack' });

// 1. Gmail scan — triggered on connect + scheduled
export const scanGmailEmails = inngest.createFunction(
  { id: 'scan-gmail', concurrency: { limit: 5 } },
  { event: 'gmail/scan.requested' },
  async ({ event, step }) => {
    const { userId, daysBack } = event.data;

    const emails = await step.run('fetch-emails', () => fetchGmailReceipts(userId, daysBack));
    const transactions = await step.run('parse-emails', () => parseEmailsWithGemini(emails));
    await step.run('save-transactions', () => saveTransactions(userId, transactions));
    await step.run('detect-subscriptions', () => detectRecurringSubscriptions(userId));
    await step.run('update-analytics', () => recalculateAnalytics(userId));

    return { transactions_found: transactions.length };
  }
);

// 2. Daily auto-scan for users with auto_scan enabled
export const dailyGmailScan = inngest.createFunction(
  { id: 'daily-gmail-scan' },
  { cron: '0 8 * * *' },
  async ({ step }) => {
    const users = await step.run('get-users', () => getUsersWithAutoScan());
    for (const user of users) {
      await step.run(`scan-${user.id}`, () =>
        inngest.send({ name: 'gmail/scan.requested', data: { userId: user.id, daysBack: 2 } })
      );
    }
  }
);

// 3. Renewal reminders
export const sendRenewalReminders = inngest.createFunction(
  { id: 'renewal-reminders' },
  { cron: '0 9 * * *' },
  async ({ step }) => {
    const upcoming = await step.run('get-upcoming', () => getUpcomingRenewals());
    for (const r of upcoming) {
      await step.run(`remind-${r.userId}`, () => sendReminderEmail(r));
    }
  }
);

// 4. Weekly AI analysis + summary email
export const weeklyAnalysis = inngest.createFunction(
  { id: 'weekly-analysis' },
  { cron: '0 10 * * 1' },
  async ({ step }) => {
    const users = await step.run('get-users', () => getUsersWithWeeklySummary());
    for (const user of users) {
      const analysis = await step.run(`analyze-${user.id}`, () => runAIAnalysis(user.id));
      await step.run(`email-${user.id}`, () => sendWeeklySummaryEmail(user, analysis));
    }
  }
);

// 5. Analytics cache refresh (after new transactions)
export const refreshAnalytics = inngest.createFunction(
  { id: 'refresh-analytics' },
  { event: 'analytics/refresh.requested' },
  async ({ event, step }) => {
    await step.run('recalculate', () => recalculateAnalytics(event.data.userId));
  }
);
```

---

## Data Flow Diagrams

### 1. Gmail Scan → Transactions → Subscription Detection

```
Browser              Vercel API           Inngest              Gmail API         Gemini          Supabase
  │                     │                   │                     │                │                │
  ├─ POST /gmail/scan ─>│                   │                     │                │                │
  │                     ├─ Trigger event ──>│                     │                │                │
  │<── 202 Accepted ────┤                   │                     │                │                │
  │                     │                   │                     │                │                │
  │                     │                   ├─ Fetch receipts ───>│                │                │
  │                     │                   │<── Emails ──────────┤                │                │
  │                     │                   │                     │                │                │
  │                     │                   ├─ Extract data ──────────────────────>│                │
  │                     │                   │<── Transactions JSON ───────────────┤                │
  │                     │                   │                     │                │                │
  │                     │                   ├─ INSERT transactions ───────────────────────────────>│
  │                     │                   ├─ Detect recurring patterns ─────────────────────────>│
  │                     │                   ├─ INSERT subscriptions ──────────────────────────────>│
  │                     │                   ├─ Recalculate analytics ─────────────────────────────>│
  │                     │                   │                     │                │                │
  │  (polls /transactions)                  │                     │                │                │
  ├─ GET /transactions ────────────────────────────────────────────────────────────────────────>│
  │<── Transaction list ───────────────────────────────────────────────────────────────────────┤
```

### 2. AI Agent Chat Flow

```
Browser              Vercel API           Supabase            Gemini (with tools)
  │                     │                   │                      │
  ├─ POST /ai/chat ────>│                   │                      │
  │                     ├─ Get user prefs ─>│                      │
  │                     │<── Budget data ───┤                      │
  │                     │                   │                      │
  │                     ├─ Send message + tool declarations ──────>│
  │                     │                   │                      │
  │                     │<── functionCall: get_spending_summary ───┤
  │<── SSE: tool_call ──┤                   │                      │
  │                     │                   │                      │
  │                     ├─ Execute tool ───>│                      │
  │                     │<── Query results ─┤                      │
  │<── SSE: tool_result ┤                   │                      │
  │                     │                   │                      │
  │                     ├─ Send tool results ──────────────────────>│
  │                     │<── functionCall: find_savings ───────────┤
  │<── SSE: tool_call ──┤                   │                      │
  │                     ├─ Execute tool ───>│                      │
  │                     │<── Results ───────┤                      │
  │<── SSE: tool_result ┤                   │                      │
  │                     │                   │                      │
  │                     ├─ Send results ───────────────────────────>│
  │                     │<── Text response ────────────────────────┤
  │<── SSE: text ───────┤                   │                      │
  │<── SSE: [DONE] ─────┤                   │                      │
```

---

## Environment Variables

```env
# .env.local

# Clerk
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...
CLERK_WEBHOOK_SECRET=whsec_...

# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...

# Gemini
GEMINI_API_KEY=AIza...

# Gmail OAuth
GOOGLE_CLIENT_ID=xxx.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=GOCSPX-...

# Inngest
INNGEST_SIGNING_KEY=signkey-...
INNGEST_EVENT_KEY=evt-...

# Resend
RESEND_API_KEY=re_...

# Sentry
SENTRY_DSN=https://xxx@sentry.io/xxx

# App
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

---

## Dependencies

```json
{
  "dependencies": {
    "next": "^15.0.0",
    "react": "^19.0.0",
    "react-dom": "^19.0.0",
    "@clerk/nextjs": "^6.0.0",
    "@supabase/supabase-js": "^2.45.0",
    "@google/genai": "^1.0.0",
    "@tanstack/react-query": "^5.60.0",
    "recharts": "^2.13.0",
    "framer-motion": "^11.0.0",
    "react-hook-form": "^7.53.0",
    "zod": "^3.23.0",
    "@hookform/resolvers": "^3.9.0",
    "inngest": "^3.25.0",
    "resend": "^4.0.0",
    "svix": "^1.40.0",
    "date-fns": "^4.1.0",
    "clsx": "^2.1.0",
    "tailwind-merge": "^2.5.0"
  },
  "devDependencies": {
    "typescript": "^5.6.0",
    "@types/react": "^19.0.0",
    "@types/node": "^22.0.0",
    "tailwindcss": "^4.0.0",
    "@tailwindcss/postcss": "^4.0.0",
    "eslint": "^9.0.0",
    "eslint-config-next": "^15.0.0"
  }
}
```

---

## Cost Estimate (Monthly)

| Service         | Free Tier              | Paid Tier      |
|----------------|------------------------|----------------|
| Vercel          | Hobby (free)           | Pro $20/mo     |
| Supabase        | 500MB, 50K rows        | Pro $25/mo     |
| Clerk           | 10,000 MAUs            | Pro $25/mo     |
| Gemini API      | 1500 req/day (2.5 Flash) | ~$0-10/mo    |
| Inngest         | 5,000 runs/mo          | $25/mo         |
| Resend          | 100 emails/day         | $20/mo         |
| Domain          | —                      | ~$1/mo         |

**MVP (free tiers): $0-1/mo**
**Scaling (paid tiers): ~$125/mo**

---

## Infrastructure Deep Dive

### Where is the MCP Server Hosted?

The MCP server serves **two different purposes**, and the hosting depends on which:

**Purpose 1: External AI clients (Claude Desktop, Cursor, etc.)**
- Runs as a **local process** on the user's machine
- Uses `StdioServerTransport` (stdin/stdout)
- User configures it in their AI client's MCP config:
  ```json
  {
    "mcpServers": {
      "fintrack": {
        "command": "npx",
        "args": ["fintrack-mcp"],
        "env": {
          "SUPABASE_URL": "https://xxx.supabase.co",
          "SUPABASE_SERVICE_ROLE_KEY": "eyJ...",
          "GEMINI_API_KEY": "AIza..."
        }
      }
    }
  }
  ```
- Published as an npm package (`fintrack-mcp`) for easy install
- This is optional — the web app works without it

**Purpose 2: Web app's own AI agent**
- The MCP tools are **NOT** used by the web app directly
- Instead, the same tool logic lives in `src/lib/ai-tool-handlers.ts` and is called by the agent orchestrator (`ai-agent.ts`) as plain functions
- Runs inside Vercel serverless functions — no separate hosting needed
- The MCP server and the web app tool handlers share the same underlying logic, but the web app doesn't go through MCP protocol

```
┌──────────────────────────────────────────────────────┐
│                    Shared Tool Logic                  │
│  (DB queries, Gemini calls, Gmail parsing)           │
├───────────────────────┬──────────────────────────────┤
│                       │                              │
│  Web App Path         │  MCP Path                    │
│  ─────────────        │  ────────                    │
│  Browser              │  Claude Desktop / Cursor     │
│    ↓                  │    ↓                         │
│  /api/ai/chat         │  MCP stdio transport         │
│    ↓                  │    ↓                         │
│  ai-agent.ts          │  mcp-server/src/index.ts     │
│    ↓                  │    ↓                         │
│  ai-tool-handlers.ts  │  mcp-server/src/tools/*.ts   │
│    ↓                  │    ↓                         │
│  Supabase + Gemini    │  Supabase + Gemini           │
└───────────────────────┴──────────────────────────────┘
```

**If you later want the MCP server accessible remotely** (e.g., a hosted MCP endpoint):
- Deploy to **Railway** ($5/mo) or **Fly.io** ($0 for small apps) as a persistent Node.js process
- Switch from `StdioServerTransport` to `SSEServerTransport` (HTTP-based)
- This is a future enhancement, not needed for MVP

---

### Where is the Database Hosted?

**Supabase** (managed PostgreSQL on AWS).

**Setup Details:**

| Config | Value |
|--------|-------|
| Provider | Supabase (free tier -> Pro $25/mo) |
| Database | PostgreSQL 15 |
| Region | `us-east-1` (closest to Vercel's default region) |
| Connection Pooling | PgBouncer (built into Supabase, enabled by default) |
| Connection String | `postgresql://postgres.[ref]:[password]@aws-0-us-east-1.pooler.supabase.com:6543/postgres` |
| Direct Connection | For migrations only: `postgresql://postgres.[ref]:[password]@db.[ref].supabase.co:5432/postgres` |

**Connection from Next.js (Vercel):**
- Use the **pooled connection** (port 6543) for all runtime queries — Vercel serverless functions open/close connections constantly, and PgBouncer handles this
- Use the **direct connection** (port 5432) only for running migrations via Supabase CLI
- The `@supabase/supabase-js` client handles this automatically — you don't manage connections directly

**Connection from Inngest (background jobs):**
- Same pooled connection string
- Inngest functions run on Vercel's infrastructure, so same network path

**Backups:**
- Supabase free tier: Daily backups, 7-day retention
- Supabase Pro: Point-in-time recovery (PITR), 30-day retention

**Schema migrations:**
- Managed via Supabase CLI (`supabase db push` / `supabase migration up`)
- Migration files stored in `supabase/migrations/`
- Run in CI/CD before deployment

---

### How Do We Connect the User's Gmail?

Full **Google OAuth 2.0** flow with the Gmail API.

#### Prerequisites
1. Create a project in [Google Cloud Console](https://console.cloud.google.com)
2. Enable the **Gmail API**
3. Configure OAuth consent screen (external, for production)
4. Create OAuth 2.0 credentials (Web application type)
5. Set redirect URI: `https://fintrack.app/api/gmail/callback`

#### OAuth Scopes
```
https://www.googleapis.com/auth/gmail.readonly
```
- **Read-only** — we cannot send, delete, or modify emails
- This is the minimum scope needed to fetch receipt emails

#### Flow

```
User clicks "Connect Gmail"
    │
    ▼
GET /api/gmail/connect
    │ Generates OAuth URL with:
    │   - client_id
    │   - redirect_uri
    │   - scope: gmail.readonly
    │   - access_type: offline  (gives us refresh_token)
    │   - prompt: consent       (forces consent screen every time)
    │   - state: encrypted user_id (CSRF protection)
    │
    ▼
User redirected to Google consent screen
    │ "FinTrack wants to view your Gmail messages"
    │ User clicks "Allow"
    │
    ▼
Google redirects to GET /api/gmail/callback?code=xxx&state=xxx
    │
    ▼
Server exchanges code for tokens:
    POST https://oauth2.googleapis.com/token
    { code, client_id, client_secret, redirect_uri, grant_type: "authorization_code" }
    │
    ├── access_token  (expires in 1 hour, used for API calls)
    └── refresh_token (long-lived, used to get new access_tokens)
    │
    ▼
Server stores refresh_token (encrypted) in users table:
    UPDATE users SET
      gmail_refresh_token = encrypt(refresh_token),
      gmail_connected = true
    │
    ▼
Trigger initial Gmail scan (via Inngest):
    inngest.send('gmail/scan.requested', { userId, daysBack: 180 })
    │
    ▼
Redirect user back to dashboard with success toast
```

#### Implementation (`src/app/api/gmail/connect/route.ts`)

```typescript
import { auth } from '@clerk/nextjs/server';
import { NextResponse } from 'next/server';
import crypto from 'crypto';

const GOOGLE_AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth';

export async function GET() {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  // Encrypt user ID as state param (CSRF protection)
  const state = crypto.createHmac('sha256', process.env.GMAIL_STATE_SECRET!)
    .update(userId).digest('hex');

  const params = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID!,
    redirect_uri: `${process.env.NEXT_PUBLIC_APP_URL}/api/gmail/callback`,
    response_type: 'code',
    scope: 'https://www.googleapis.com/auth/gmail.readonly',
    access_type: 'offline',
    prompt: 'consent',
    state,
  });

  return NextResponse.redirect(`${GOOGLE_AUTH_URL}?${params}`);
}
```

#### Implementation (`src/app/api/gmail/callback/route.ts`)

```typescript
import { auth } from '@clerk/nextjs/server';
import { createServerClient } from '@/lib/supabase/server';
import { inngest } from '@/lib/inngest';
import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';

export async function GET(req: NextRequest) {
  const { userId } = await auth();
  if (!userId) return NextResponse.redirect('/sign-in');

  const code = req.nextUrl.searchParams.get('code');
  const state = req.nextUrl.searchParams.get('state');

  // Verify state (CSRF)
  const expectedState = crypto.createHmac('sha256', process.env.GMAIL_STATE_SECRET!)
    .update(userId).digest('hex');
  if (state !== expectedState) return NextResponse.redirect('/dashboard/settings?error=invalid_state');

  // Exchange code for tokens
  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      code,
      client_id: process.env.GOOGLE_CLIENT_ID,
      client_secret: process.env.GOOGLE_CLIENT_SECRET,
      redirect_uri: `${process.env.NEXT_PUBLIC_APP_URL}/api/gmail/callback`,
      grant_type: 'authorization_code',
    }),
  });

  const tokens = await tokenRes.json();
  if (!tokens.refresh_token) return NextResponse.redirect('/dashboard/settings?error=no_refresh_token');

  // Store encrypted refresh token
  const supabase = await createServerClient();
  const { data: user } = await supabase
    .from('users').select('id').eq('clerk_id', userId).single();

  await supabase.from('users').update({
    gmail_refresh_token: encrypt(tokens.refresh_token), // AES-256 encryption
    gmail_connected: true,
    last_gmail_scan: new Date().toISOString(),
  }).eq('id', user!.id);

  // Trigger initial scan (last 6 months)
  await inngest.send({
    name: 'gmail/scan.requested',
    data: { userId: user!.id, daysBack: 180 },
  });

  return NextResponse.redirect('/dashboard?gmail=connected');
}
```

#### Token Refresh (used before every Gmail API call)

```typescript
// src/lib/gmail.ts

async function getAccessToken(userId: string): Promise<string> {
  const supabase = createAdminClient();
  const { data: user } = await supabase
    .from('users')
    .select('gmail_refresh_token')
    .eq('id', userId)
    .single();

  const refreshToken = decrypt(user!.gmail_refresh_token);

  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      refresh_token: refreshToken,
      client_id: process.env.GOOGLE_CLIENT_ID,
      client_secret: process.env.GOOGLE_CLIENT_SECRET,
      grant_type: 'refresh_token',
    }),
  });

  const { access_token } = await res.json();
  return access_token;
}
```

#### Gmail API Query (fetching receipt emails)

```typescript
// src/lib/gmail.ts

export async function fetchGmailReceipts(userId: string, daysBack: number) {
  const accessToken = await getAccessToken(userId);
  const afterDate = new Date(Date.now() - daysBack * 86400000);
  const afterStr = `${afterDate.getFullYear()}/${afterDate.getMonth() + 1}/${afterDate.getDate()}`;

  // Gmail search query — targets receipt/invoice/payment emails
  const query = encodeURIComponent(
    `(subject:(receipt OR invoice OR payment OR order OR confirmation OR subscription OR charged OR billing) ` +
    `OR from:(noreply OR no-reply OR receipt OR billing OR payments)) ` +
    `after:${afterStr} ` +
    `-category:promotions -category:social`
  );

  // Fetch message IDs
  const listRes = await fetch(
    `https://gmail.googleapis.com/gmail/v1/users/me/messages?q=${query}&maxResults=500`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  const { messages = [] } = await listRes.json();

  // Fetch each message's metadata + snippet (NOT full body)
  const emails = await Promise.all(
    messages.map(async (msg: { id: string }) => {
      const msgRes = await fetch(
        `https://gmail.googleapis.com/gmail/v1/users/me/messages/${msg.id}?format=metadata&metadataHeaders=Subject&metadataHeaders=From&metadataHeaders=Date`,
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      const data = await msgRes.json();
      const headers = data.payload.headers;
      return {
        id: data.id,
        subject: headers.find((h: any) => h.name === 'Subject')?.value ?? '',
        from: headers.find((h: any) => h.name === 'From')?.value ?? '',
        date: headers.find((h: any) => h.name === 'Date')?.value ?? '',
        snippet: data.snippet, // ~200 char preview, no HTML
      };
    })
  );

  return emails;
}
```

**Privacy note:** We only fetch `format=metadata` + `snippet`. We **never** download the full email body. The snippet (Google's auto-generated ~200 char preview) is enough for Gemini to extract merchant, amount, and date. No email content is stored in our database.

---

### How Do We Parse and Store Data Accurately?

This is the hardest problem. Email receipts vary wildly — Amazon vs Netflix vs Uber vs DoorDash all look completely different. Here's how we handle it:

#### Step 1: Structured Output from Gemini

We use Gemini's **`responseMimeType: 'application/json'`** with a strict **`responseSchema`** to guarantee consistent extraction:

```typescript
// src/lib/email-parser.ts

const EXTRACTION_SCHEMA = {
  type: 'object',
  properties: {
    is_transaction: { type: 'boolean', description: 'Is this email about a financial transaction?' },
    merchant_name: { type: 'string', description: 'Normalized merchant name (e.g. "Netflix", not "Netflix, Inc.")' },
    amount: { type: 'number', description: 'Transaction amount as a number (e.g. 15.49, not "$15.49")' },
    currency: { type: 'string', description: 'ISO 4217 currency code (e.g. USD, EUR, GBP)' },
    transaction_date: { type: 'string', description: 'Date in YYYY-MM-DD format' },
    type: { type: 'string', enum: ['expense', 'income', 'refund'] },
    category: {
      type: 'string',
      enum: [
        'food_dining', 'groceries', 'transport', 'entertainment',
        'shopping', 'software', 'subscriptions', 'utilities',
        'health', 'education', 'travel', 'finance', 'housing',
        'personal_care', 'gifts', 'income', 'refund', 'other'
      ],
    },
    is_recurring: { type: 'boolean', description: 'Does this look like a recurring/subscription charge?' },
    confidence: { type: 'number', description: 'How confident are you (0.0 to 1.0)?' },
    items: {
      type: 'array',
      description: 'Individual line items if this is a multi-item receipt (e.g. Amazon order)',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          amount: { type: 'number' },
          category: { type: 'string' },
        },
      },
    },
  },
  required: ['is_transaction', 'confidence'],
};

export async function parseEmailReceipt(email: GmailEmail) {
  const response = await genAI.models.generateContent({
    model: GEMINI_MODEL,
    contents: `Extract transaction details from this email.

Subject: ${email.subject}
From: ${email.from}
Date: ${email.date}
Preview: ${email.snippet}

Rules:
- merchant_name: Use the common brand name, not legal entity (e.g. "Amazon" not "AMZN MKTP US")
- amount: The TOTAL charged amount. If there are multiple items, use the total.
- transaction_date: The date the charge occurred, not the email date (fall back to email date if unclear)
- is_recurring: True if this looks like a subscription or regular recurring charge
- confidence: 0.9+ for clear receipts, 0.5-0.8 for ambiguous, below 0.5 for guesses
- If this is NOT a transaction email (newsletter, promo, etc), set is_transaction to false`,
    generationConfig: {
      responseMimeType: 'application/json',
      responseSchema: EXTRACTION_SCHEMA,
    },
  });

  return JSON.parse(response.text ?? '{}');
}
```

#### Step 2: Deduplication

The same transaction can appear in multiple emails (order confirmation + shipping + delivery). We prevent duplicates:

```typescript
// src/lib/deduplication.ts

export async function isDuplicate(
  userId: string,
  merchant: string,
  amount: number,
  date: string,
): Promise<boolean> {
  const supabase = createAdminClient();

  // Check for existing transaction with same merchant + amount + date (±2 days)
  const startDate = new Date(new Date(date).getTime() - 2 * 86400000).toISOString().split('T')[0];
  const endDate = new Date(new Date(date).getTime() + 2 * 86400000).toISOString().split('T')[0];

  const { data } = await supabase
    .from('transactions')
    .select('id')
    .eq('user_id', userId)
    .ilike('merchant_name', `%${merchant}%`)
    .eq('amount', amount)
    .gte('transaction_date', startDate)
    .lte('transaction_date', endDate)
    .limit(1);

  return (data?.length ?? 0) > 0;
}
```

#### Step 3: Confidence Thresholds

Not all extractions are trustworthy. We use tiered handling:

| Confidence | Action |
|-----------|--------|
| **0.85+** | Auto-save as confirmed transaction |
| **0.60 - 0.84** | Save as transaction, flag for user review |
| **Below 0.60** | Save as email_receipt only (status: `skipped`), don't create transaction |

```typescript
// In the Inngest scan function:

for (const email of emails) {
  const parsed = await parseEmailReceipt(email);

  if (!parsed.is_transaction) continue;

  // Dedup check
  if (await isDuplicate(userId, parsed.merchant_name, parsed.amount, parsed.transaction_date)) continue;

  if (parsed.confidence >= 0.60) {
    // Save transaction
    const { data: txn } = await supabase.from('transactions').insert({
      user_id: userId,
      merchant_name: parsed.merchant_name,
      amount: parsed.amount,
      currency: parsed.currency ?? 'USD',
      transaction_date: parsed.transaction_date,
      type: parsed.type,
      category: parsed.category,
      is_recurring: parsed.is_recurring,
      source: 'gmail',
      ai_confidence: parsed.confidence,
      ai_tags: parsed.confidence < 0.85 ? ['needs_review'] : [],
    }).select().single();

    // Save receipt link
    await supabase.from('email_receipts').insert({
      user_id: userId,
      email_id: email.id,
      subject: email.subject,
      from_address: email.from,
      received_date: email.date,
      transaction_id: txn!.id,
      extracted_merchant: parsed.merchant_name,
      extracted_amount: parsed.amount,
      extracted_date: parsed.transaction_date,
      extracted_category: parsed.category,
      status: 'success',
      ai_confidence: parsed.confidence,
    });
  } else {
    // Low confidence — save receipt only, skip transaction
    await supabase.from('email_receipts').insert({
      user_id: userId,
      email_id: email.id,
      subject: email.subject,
      from_address: email.from,
      received_date: email.date,
      status: 'skipped',
      ai_confidence: parsed.confidence,
    });
  }
}
```

#### Step 4: Multi-Item Receipts (e.g., Amazon)

Amazon orders often contain multiple items in one email. The schema's `items` array handles this:

```typescript
// If Gemini returns items, we still save ONE transaction for the total
// but store the item breakdown in the description field for the AI agent to reference

if (parsed.items && parsed.items.length > 1) {
  transaction.description = `Items: ${parsed.items.map(i => `${i.name} ($${i.amount})`).join(', ')}`;
  // Category is based on the dominant item category
  transaction.category = getMostExpensiveItemCategory(parsed.items);
}
```

---

### How Are We Categorizing the User's Spend?

Three-layer categorization system: AI → Merchant Memory → User Override.

#### Layer 1: AI Categorization at Parse Time

When Gemini parses an email receipt, it assigns a category based on:
- Merchant name (e.g., "Uber" → `transport`, "Netflix" → `subscriptions`)
- Email context (subject line, sender, snippet content)
- The `responseSchema` constrains it to our predefined category enum

This handles ~80% of transactions correctly out of the box.

#### Layer 2: Merchant Category Memory

We maintain a **merchant-to-category mapping table** that learns from user corrections:

```sql
-- Added to migrations
CREATE TABLE merchant_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,

  merchant_name_normalized TEXT NOT NULL, -- Lowercase, trimmed
  category VARCHAR(50) NOT NULL,
  subcategory TEXT,

  source VARCHAR(20) DEFAULT 'ai' CHECK (source IN ('ai', 'user')),
  usage_count INTEGER DEFAULT 1,       -- How many times this mapping was used

  UNIQUE(user_id, merchant_name_normalized)
);

CREATE INDEX idx_merchant_cat_user ON merchant_categories(user_id, merchant_name_normalized);
```

Before AI categorization, we check if the merchant already has a user-defined category:

```typescript
// src/lib/categorization.ts

export async function categorizeTransaction(
  userId: string,
  merchantName: string,
  aiCategory: string,
): Promise<{ category: string; source: 'user' | 'ai' }> {
  const supabase = createAdminClient();
  const normalized = merchantName.toLowerCase().trim();

  // Check merchant memory first
  const { data: mapping } = await supabase
    .from('merchant_categories')
    .select('category, source')
    .eq('user_id', userId)
    .eq('merchant_name_normalized', normalized)
    .single();

  if (mapping) {
    // Increment usage count
    await supabase
      .from('merchant_categories')
      .update({ usage_count: supabase.rpc('increment', { x: 1 }) })
      .eq('user_id', userId)
      .eq('merchant_name_normalized', normalized);

    return { category: mapping.category, source: mapping.source };
  }

  // No existing mapping — use AI category and save it
  await supabase.from('merchant_categories').insert({
    user_id: userId,
    merchant_name_normalized: normalized,
    category: aiCategory,
    source: 'ai',
  });

  return { category: aiCategory, source: 'ai' };
}
```

#### Layer 3: User Override

When a user manually changes a transaction's category in the UI:

```typescript
// PATCH /api/transactions/[id]

// When user changes category:
if (body.category && body.category !== existingTransaction.category) {
  // Update the transaction
  await supabase.from('transactions')
    .update({ category: body.category })
    .eq('id', id);

  // Update merchant memory (override AI with user preference)
  const normalized = existingTransaction.merchant_name.toLowerCase().trim();
  await supabase.from('merchant_categories')
    .upsert({
      user_id: userId,
      merchant_name_normalized: normalized,
      category: body.category,
      source: 'user', // User override takes priority
    }, { onConflict: 'user_id, merchant_name_normalized' });

  // Retroactively update ALL transactions from this merchant that still have AI category
  await supabase.from('transactions')
    .update({ category: body.category })
    .eq('user_id', userId)
    .ilike('merchant_name', `%${existingTransaction.merchant_name}%`)
    .neq('category', body.category);
}
```

**Key behavior:** When a user corrects "Starbucks" from `other` to `food_dining`:
1. That transaction is updated
2. The merchant memory saves `starbucks → food_dining (source: user)`
3. **All past** Starbucks transactions are retroactively recategorized
4. **All future** Starbucks transactions will automatically use `food_dining`

#### Category List

| Category | Examples |
|----------|----------|
| `food_dining` | Restaurants, DoorDash, Uber Eats, Starbucks |
| `groceries` | Walmart Grocery, Instacart, Whole Foods |
| `transport` | Uber, Lyft, gas stations, parking |
| `entertainment` | Movies, concerts, games, streaming |
| `shopping` | Amazon, Target, clothing stores |
| `software` | SaaS tools, app purchases |
| `subscriptions` | Netflix, Spotify, gym memberships |
| `utilities` | Electric, water, internet, phone |
| `health` | Pharmacy, doctor, insurance |
| `education` | Courses, books, tuition |
| `travel` | Hotels, flights, Airbnb |
| `finance` | Bank fees, interest, investments |
| `housing` | Rent, mortgage, home repairs |
| `personal_care` | Haircut, cosmetics, spa |
| `gifts` | Gifts, donations, charity |
| `income` | Salary, freelance, refunds |
| `other` | Anything uncategorized |

#### How the AI Agent Uses Categories

When the user asks "what am I spending on food?", the agent:
1. Calls `categorize_spending` tool with `category: "food_dining"`
2. Gets back merchant-level breakdown (Starbucks: $45, DoorDash: $120, etc.)
3. Synthesizes: "You spent $245 on food this month. DoorDash is your biggest expense at $120 (49%). That's up 15% from last month."

The agent can also cross-reference categories:
- "You're paying for both Netflix ($15.49) and Hulu ($17.99). You could save $15/mo by dropping one."
- "Your food_dining spend is 3x your groceries spend. Cooking more could save ~$150/mo."

---

## Gemini API Call Budget

### Where Gemini Gets Called

| Trigger | Calls Per Trigger | Frequency | Notes |
|---------|------------------|-----------|-------|
| **Gmail scan (per email)** | 1 per email | On connect + daily | Biggest cost driver |
| **AI chat (per message)** | 1-5 per message | On user interaction | Agent loop: 1 call per tool round + 1 for final response |
| **Weekly AI analysis** | 1 per user | Weekly (cron) | Summarizes 90 days of data |
| **analyze_spending (MCP)** | 1 | On demand | Called by agent or MCP client |

### Estimating Gmail Scan Volume

The number of emails found depends entirely on how active the user is. Here's a realistic estimate:

| User Type | Receipts/Month | 6-Month Initial Scan | Daily Scan (2 days) |
|-----------|---------------|----------------------|---------------------|
| Light spender | 15-25 | 90-150 emails | 1-2 emails |
| Average | 30-60 | 180-360 emails | 2-4 emails |
| Heavy spender | 80-150 | 480-900 emails | 5-10 emails |

**Problem**: Parsing 1 email = 1 Gemini call. An initial scan of 300 emails = 300 API calls. At 15 RPM (free tier rate limit for 2.5 Flash), that's 20 minutes just for rate limiting. And if you have 50 users onboarding the same day, that's 15,000 calls.

### Solution: Batch Emails into Fewer Calls

Instead of 1 call per email, we batch **10 emails per Gemini call**:

```typescript
// src/lib/email-parser.ts

const BATCH_SIZE = 10;

export async function parseEmailBatch(emails: GmailEmail[]): Promise<ParsedTransaction[]> {
  // Build a numbered list of emails for Gemini
  const emailList = emails.map((e, i) =>
    `[Email ${i + 1}]\nSubject: ${e.subject}\nFrom: ${e.from}\nDate: ${e.date}\nPreview: ${e.snippet}`
  ).join('\n\n---\n\n');

  const response = await genAI.models.generateContent({
    model: GEMINI_MODEL,
    contents: `Extract transaction details from each of the following ${emails.length} emails.
For each email, determine if it's a financial transaction. Skip promotional emails, newsletters, and shipping notifications without charges.

${emailList}

Return a JSON array with one object per email (in order). Use null for emails that aren't transactions.`,
    generationConfig: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            email_index: { type: 'number' },
            is_transaction: { type: 'boolean' },
            merchant_name: { type: 'string' },
            amount: { type: 'number' },
            currency: { type: 'string' },
            transaction_date: { type: 'string' },
            type: { type: 'string', enum: ['expense', 'income', 'refund'] },
            category: { type: 'string' },
            is_recurring: { type: 'boolean' },
            confidence: { type: 'number' },
          },
          required: ['email_index', 'is_transaction'],
        },
      },
    },
  });

  return JSON.parse(response.text ?? '[]');
}

// Usage in scan function:
export async function parseAllEmails(emails: GmailEmail[]) {
  const results: ParsedTransaction[] = [];

  // Process in batches of 10
  for (let i = 0; i < emails.length; i += BATCH_SIZE) {
    const batch = emails.slice(i, i + BATCH_SIZE);
    const parsed = await parseEmailBatch(batch);
    results.push(...parsed.filter(p => p.is_transaction && p.confidence > 0.6));

    // Rate limit: small delay between batches
    if (i + BATCH_SIZE < emails.length) {
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
  }

  return results;
}
```

### Revised Call Count (with Batching)

| Scenario | Emails | Calls (1-per-email) | Calls (batched, 10/call) | Savings |
|----------|--------|---------------------|--------------------------|---------|
| Initial scan (light) | 100 | 100 | **10** | 90% |
| Initial scan (average) | 300 | 300 | **30** | 90% |
| Initial scan (heavy) | 600 | 600 | **60** | 90% |
| Daily scan | 3 | 3 | **1** | 67% |

### Monthly API Call Budget Per User

| Action | Calls/Month |
|--------|-------------|
| Daily Gmail scan (30 days × 1 batch) | ~30 |
| AI chat (~20 messages × 2 avg rounds) | ~40 |
| Weekly AI analysis (4 × 1) | 4 |
| **Total per user** | **~74 calls/month** |

### Free Tier Limits (Gemini 2.5 Flash)

| Limit | Value |
|-------|-------|
| Requests per minute (RPM) | 15 |
| Requests per day (RPD) | 1,500 |
| Tokens per minute (TPM) | 250,000 |

At **74 calls/user/month** (~2.5/day), the free tier supports **~600 daily active users** before hitting the 1,500 RPD limit. For the initial scan (30-60 batched calls per onboarding), stagger onboarding via Inngest queue with concurrency limits.

### Paid Tier ($0.15/M input tokens, $0.60/M output tokens for 2.5 Flash)

Each batch call uses roughly:
- Input: ~2,000 tokens (10 emails × ~200 token snippet each)
- Output: ~500 tokens (JSON array)

At 74 calls/user/month:
- Input: 74 × 2,000 = 148,000 tokens = **$0.02/user/month**
- Output: 74 × 500 = 37,000 tokens = **$0.02/user/month**
- **Total: ~$0.04/user/month**

Even with 1,000 users, that's **$40/month** for Gemini API.

---

## Custom Analytics Period

Users should control their analytics window. This affects the dashboard, analytics page, and AI agent.

### User Preference: Default Analytics Window

Add to `user_preferences` table:

```sql
ALTER TABLE user_preferences
  ADD COLUMN default_analytics_days INTEGER DEFAULT 30
    CHECK (default_analytics_days IN (7, 14, 30, 60, 90, 180, 365));
```

Available presets:
| Label | Value |
|-------|-------|
| Last 7 days | 7 |
| Last 14 days | 14 |
| Last 30 days (default) | 30 |
| Last 60 days | 60 |
| Last 90 days | 90 |
| Last 6 months | 180 |
| Last year | 365 |

### Settings UI

In the settings page, a simple selector:

```tsx
// In src/app/dashboard/settings/page.tsx

<div>
  <label>Default analytics period</label>
  <Select
    value={prefs.default_analytics_days}
    onValueChange={(val) => updatePreference('default_analytics_days', Number(val))}
  >
    <SelectItem value="7">Last 7 days</SelectItem>
    <SelectItem value="14">Last 14 days</SelectItem>
    <SelectItem value="30">Last 30 days</SelectItem>
    <SelectItem value="60">Last 60 days</SelectItem>
    <SelectItem value="90">Last 90 days</SelectItem>
    <SelectItem value="180">Last 6 months</SelectItem>
    <SelectItem value="365">Last year</SelectItem>
  </Select>
</div>
```

### Dashboard & Analytics Page: Date Range Picker

The user can also override the default per-page with a date range picker:

```tsx
// src/components/dashboard/date-range-picker.tsx

import { useState } from 'react';
import { subDays, format } from 'date-fns';

interface DateRange {
  startDate: string; // YYYY-MM-DD
  endDate: string;
}

const PRESETS = [
  { label: '7D', days: 7 },
  { label: '14D', days: 14 },
  { label: '30D', days: 30 },
  { label: '60D', days: 60 },
  { label: '90D', days: 90 },
  { label: '6M', days: 180 },
  { label: '1Y', days: 365 },
];

export function DateRangePicker({
  defaultDays,
  onChange,
}: {
  defaultDays: number;
  onChange: (range: DateRange) => void;
}) {
  const [activeDays, setActiveDays] = useState(defaultDays);

  function selectPreset(days: number) {
    setActiveDays(days);
    onChange({
      startDate: format(subDays(new Date(), days), 'yyyy-MM-dd'),
      endDate: format(new Date(), 'yyyy-MM-dd'),
    });
  }

  return (
    <div className="flex items-center gap-1">
      {PRESETS.map(p => (
        <button
          key={p.days}
          onClick={() => selectPreset(p.days)}
          className={`px-3 py-1 rounded-md text-sm ${
            activeDays === p.days
              ? 'bg-primary text-primary-foreground'
              : 'bg-muted text-muted-foreground hover:bg-muted/80'
          }`}
        >
          {p.label}
        </button>
      ))}
    </div>
  );
}
```

### How It Flows Through the App

```
Settings: default_analytics_days = 30  (stored in user_preferences)
                │
                ▼
Dashboard loads → reads default from prefs → fetches last 30 days
                │
                ▼
User clicks "90D" in date picker → override for this session
                │
                ▼
All widgets re-fetch with new date range:
  - GET /api/analytics/overview?start=2025-11-15&end=2026-02-14
  - GET /api/analytics/category?start=2025-11-15&end=2026-02-14
  - GET /api/analytics/trends?start=2025-11-15&end=2026-02-14
  - GET /api/transactions?start=2025-11-15&end=2026-02-14
```

### Updated Analytics API Route

```typescript
// src/app/api/analytics/overview/route.ts

export async function GET(req: NextRequest) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const supabase = await createServerClient();
  const params = req.nextUrl.searchParams;

  // If no dates provided, use user's default preference
  let startDate = params.get('start');
  let endDate = params.get('end');

  if (!startDate || !endDate) {
    const { data: prefs } = await supabase
      .from('user_preferences')
      .select('default_analytics_days')
      .single();

    const days = prefs?.default_analytics_days ?? 30;
    endDate = new Date().toISOString().split('T')[0];
    startDate = new Date(Date.now() - days * 86400000).toISOString().split('T')[0];
  }

  // Fetch transactions in range
  const { data: transactions } = await supabase
    .from('transactions')
    .select('amount, category, type, is_recurring, transaction_date')
    .gte('transaction_date', startDate)
    .lte('transaction_date', endDate);

  // Calculate summary
  let totalExpenses = 0, totalIncome = 0, recurringTotal = 0;
  const categoryBreakdown: Record<string, number> = {};

  for (const t of transactions ?? []) {
    const amt = Number(t.amount);
    if (t.type === 'income') { totalIncome += amt; continue; }
    if (t.type === 'refund') { totalExpenses -= amt; continue; }
    totalExpenses += amt;
    if (t.is_recurring) recurringTotal += amt;
    const cat = t.category ?? 'other';
    categoryBreakdown[cat] = (categoryBreakdown[cat] ?? 0) + amt;
  }

  return NextResponse.json({
    period: { start: startDate, end: endDate },
    total_expenses: totalExpenses,
    total_income: totalIncome,
    net: totalIncome - totalExpenses,
    recurring_total: recurringTotal,
    one_time_total: totalExpenses - recurringTotal,
    transaction_count: transactions?.length ?? 0,
    category_breakdown: categoryBreakdown,
  });
}
```

### Updated AI Agent Context

The agent also respects the user's analytics window. When the user asks "how much did I spend?", the agent uses their default period:

```typescript
// In ai-agent.ts system prompt, add:

const systemPrompt = `You are FinTrack AI, an intelligent financial assistant.
...
The user's default analytics window is ${prefs.default_analytics_days} days.
When the user asks about spending without specifying a date range, use the last ${prefs.default_analytics_days} days.
...`;
```

And the `get_spending_summary` tool gains a `days` parameter:

```typescript
// Add to agentTools:
{
  name: 'get_spending_summary',
  description: '...',
  parameters: {
    type: 'object',
    properties: {
      period: { type: 'string', enum: ['this_week', 'this_month', 'last_month', 'this_year', 'custom', 'last_n_days'] },
      days: { type: 'number', description: 'Number of days (for last_n_days period). Uses user default if not specified.' },
      start_date: { type: 'string', description: 'For custom period (YYYY-MM-DD)' },
      end_date: { type: 'string', description: 'For custom period (YYYY-MM-DD)' },
    },
    required: ['period'],
  },
},
```

### Updated TanStack Query Hook

```tsx
// src/hooks/use-analytics.ts

export function useAnalyticsOverview(dateRange?: DateRange) {
  return useQuery({
    queryKey: ['analytics', 'overview', dateRange],
    queryFn: () => {
      const params = new URLSearchParams();
      if (dateRange?.startDate) params.set('start', dateRange.startDate);
      if (dateRange?.endDate) params.set('end', dateRange.endDate);
      return fetch(`/api/analytics/overview?${params}`).then(r => r.json());
    },
  });
}

export function useCategoryBreakdown(dateRange?: DateRange) {
  return useQuery({
    queryKey: ['analytics', 'category', dateRange],
    queryFn: () => {
      const params = new URLSearchParams();
      if (dateRange?.startDate) params.set('start', dateRange.startDate);
      if (dateRange?.endDate) params.set('end', dateRange.endDate);
      return fetch(`/api/analytics/category?${params}`).then(r => r.json());
    },
  });
}
```

### Dashboard Page (Wired Together)

```tsx
// src/app/dashboard/page.tsx (client component portion)
'use client';

import { useState } from 'react';
import { subDays, format } from 'date-fns';
import { DateRangePicker } from '@/components/dashboard/date-range-picker';
import { useAnalyticsOverview, useCategoryBreakdown } from '@/hooks/use-analytics';

export default function DashboardClient({ defaultDays }: { defaultDays: number }) {
  const [dateRange, setDateRange] = useState({
    startDate: format(subDays(new Date(), defaultDays), 'yyyy-MM-dd'),
    endDate: format(new Date(), 'yyyy-MM-dd'),
  });

  const { data: overview } = useAnalyticsOverview(dateRange);
  const { data: categories } = useCategoryBreakdown(dateRange);

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <DateRangePicker defaultDays={defaultDays} onChange={setDateRange} />
      </div>

      {/* All widgets receive the same date range */}
      <StatCards data={overview} />
      <SpendingChart dateRange={dateRange} />
      <CategoryPieChart data={categories} />
      <MonthlyTrendChart dateRange={dateRange} />
    </div>
  );
}
```

---

## UI Design System

> Adapted from [glow-sub-buddy](https://github.com/prathamsinha2/glow-sub-buddy) reference repo. All patterns below are converted from Vite + React Router to **Next.js 15 App Router** conventions (server components by default, `'use client'` where needed, `<Link>` from `next/link`, Clerk auth instead of custom login).

### Design Philosophy

- **Dark-only** — no light mode. Deep blue-black background with glassmorphic surfaces.
- **Glassmorphism** — translucent cards with `backdrop-blur-xl` and subtle blue-tinted borders.
- **Neon accents** — pulsing cyan glow on AI elements, blue glow on CTAs.
- **Monospace numbers** — JetBrains Mono for all financial figures (`$127.45`, percentages).
- **Motion-first** — staggered fade-up on mount, hover lifts on cards, pulse-glow on AI icons.

---

### Color Palette (CSS Variables)

All colors use HSL without `hsl()` wrapper so Tailwind opacity modifiers work (e.g. `bg-primary/20`).

```css
/* src/app/globals.css */

@layer base {
  :root {
    /* Core surfaces */
    --background: 213 39% 5%;           /* #0A0E14 — near-black with blue tint */
    --foreground: 210 20% 98%;          /* #F9FAFB — off-white text */

    --card: 213 30% 10%;               /* #141B26 — elevated surface */
    --card-foreground: 210 20% 98%;

    --popover: 213 30% 10%;
    --popover-foreground: 210 20% 98%;

    /* Brand blue */
    --primary: 217 91% 60%;            /* #3B82F6 — Tailwind blue-500 */
    --primary-foreground: 0 0% 100%;

    /* Neutral surfaces */
    --secondary: 213 30% 14%;          /* #1C2636 — input backgrounds, inactive tabs */
    --secondary-foreground: 210 20% 98%;

    --muted: 213 25% 14%;
    --muted-foreground: 215 14% 65%;   /* #9CA3AF — secondary text */

    --accent: 213 30% 14%;
    --accent-foreground: 210 20% 98%;

    /* Destructive */
    --destructive: 0 84% 60%;          /* #EF4444 — red for danger zones */
    --destructive-foreground: 0 0% 100%;

    /* Borders & focus rings */
    --border: 215 25% 16%;             /* subtle dark border */
    --input: 215 25% 16%;
    --ring: 217 91% 60%;

    --radius: 0.75rem;                 /* 12px — default border radius */

    /* Extended accent palette */
    --neon-blue: 187 100% 50%;         /* #00E5FF — cyan neon for AI elements */
    --purple-accent: 258 90% 66%;      /* #7C3AED — purple for gradients */
    --emerald: 160 84% 39%;            /* #10B981 — green for positive/savings */
    --amber: 38 92% 50%;               /* #F59E0B — amber for warnings/urgency */

    /* Glassmorphism tokens */
    --surface-elevated: 213 30% 10%;
    --surface-hover: 213 25% 17%;
    --glass-bg: 213 30% 10% / 0.6;     /* 60% opacity card */
    --glass-border: 217 91% 60% / 0.1; /* 10% opacity blue border */

    /* Sidebar */
    --sidebar-background: 213 39% 4%;  /* darker than main bg */
    --sidebar-foreground: 215 14% 65%;
    --sidebar-primary: 217 91% 60%;
    --sidebar-primary-foreground: 0 0% 100%;
    --sidebar-accent: 217 91% 60% / 0.1;
    --sidebar-accent-foreground: 210 20% 98%;
    --sidebar-border: 217 91% 60% / 0.1;
    --sidebar-ring: 217 91% 60%;
  }
}
```

---

### Typography

```
Fonts loaded via Google Fonts (in layout.tsx <head> or next/font):
  - Inter: wght@300;400;500;600;700;800 — body, headings, UI
  - JetBrains Mono: wght@400;500;600;700 — financial numbers, code

Tailwind config:
  fontFamily: {
    sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
    mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
  }
```

**Usage patterns:**
- **Page titles**: `text-2xl font-bold text-foreground` (Inter 700, 24px)
- **Section headers**: `text-sm font-semibold text-foreground` (Inter 600, 14px)
- **Body text**: `text-sm text-muted-foreground` (Inter 400, 14px)
- **Captions**: `text-xs text-muted-foreground` (Inter 400, 12px)
- **Financial numbers**: `font-mono font-bold text-foreground` (JetBrains Mono 700) — applied via `.stat-number` class
- **All headings**: `tracking-tight` (tighter letter spacing)

---

### Tailwind Config Extensions

```typescript
// tailwind.config.ts — key extensions beyond shadcn defaults

export default {
  darkMode: ['class'],
  theme: {
    extend: {
      colors: {
        // Extended palette mapped to CSS variables
        neon: 'hsl(var(--neon-blue))',
        purple: 'hsl(var(--purple-accent))',
        emerald: 'hsl(var(--emerald))',
        amber: 'hsl(var(--amber))',
        sidebar: {
          DEFAULT: 'hsl(var(--sidebar-background))',
          foreground: 'hsl(var(--sidebar-foreground))',
          primary: 'hsl(var(--sidebar-primary))',
          'primary-foreground': 'hsl(var(--sidebar-primary-foreground))',
          accent: 'hsl(var(--sidebar-accent))',
          'accent-foreground': 'hsl(var(--sidebar-accent-foreground))',
          border: 'hsl(var(--sidebar-border))',
          ring: 'hsl(var(--sidebar-ring))',
        },
      },
      keyframes: {
        'fade-in': {
          '0%': { opacity: '0', transform: 'translateY(20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'fade-in-left': {
          '0%': { opacity: '0', transform: 'translateX(-20px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
        'scale-in': {
          '0%': { opacity: '0', transform: 'scale(0.95)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
      },
      animation: {
        'fade-in': 'fade-in 0.6s ease-out forwards',
        'fade-in-left': 'fade-in-left 0.6s ease-out forwards',
        'scale-in': 'scale-in 0.4s ease-out forwards',
      },
    },
  },
  plugins: [require('tailwindcss-animate')],
} satisfies Config;
```

---

### Component Classes (globals.css)

```css
@layer components {
  /* ── Cards ── */
  .glass-card {
    @apply bg-card/60 backdrop-blur-xl border border-primary/10 rounded-xl;
  }

  .glass-card-hover {
    @apply glass-card transition-all duration-300 hover:-translate-y-1 hover:border-primary/30;
    &:hover {
      box-shadow: 0 12px 40px rgba(0, 0, 0, 0.8), 0 0 0 1px rgba(59, 130, 246, 0.3);
    }
  }

  /* ── Glow effects ── */
  .glow-blue {
    box-shadow: 0 0 20px hsl(217 91% 60% / 0.3), 0 0 40px hsl(217 91% 60% / 0.1);
  }

  .glow-neon {
    box-shadow: 0 0 20px hsl(187 100% 50% / 0.3), 0 0 40px hsl(187 100% 50% / 0.1);
  }

  /* ── Text gradients ── */
  .text-gradient {
    @apply bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-purple-400;
  }

  .text-gradient-hero {
    @apply bg-clip-text text-transparent;
    background-image: linear-gradient(135deg, hsl(217 91% 70%), hsl(258 90% 66%));
  }

  /* ── Backgrounds ── */
  .bg-hero-gradient {
    background: linear-gradient(135deg, hsl(213 39% 5%) 0%, hsl(213 25% 17%) 100%);
  }

  /* ── Inputs ── */
  .input-dark {
    @apply bg-secondary border border-primary/20 rounded-lg px-4 py-3 text-foreground
           placeholder:text-muted-foreground/60 focus:border-primary focus:ring-2
           focus:ring-primary/20 transition-all outline-none;
  }

  /* ── Stat numbers ── */
  .stat-number {
    @apply font-mono font-bold text-foreground;
  }

  /* ── Navigation ── */
  .nav-item {
    @apply flex items-center gap-3 px-3 py-2.5 rounded-lg text-muted-foreground
           transition-all duration-200 hover:bg-primary/10 hover:text-foreground;
  }

  .nav-item-active {
    @apply nav-item bg-gradient-to-r from-primary/20 to-transparent
           text-foreground border-l-[3px] border-primary;
  }

  /* ── Badges ── */
  .badge-emerald {
    @apply bg-emerald/10 text-emerald border border-emerald/20 px-2.5 py-0.5
           rounded-full text-xs font-medium;
  }

  .badge-amber {
    @apply bg-amber/10 text-amber border border-amber/20 px-2.5 py-0.5
           rounded-full text-xs font-medium;
  }

  .badge-destructive {
    @apply bg-destructive/10 text-destructive border border-destructive/20 px-2.5 py-0.5
           rounded-full text-xs font-medium;
  }

  /* ── Suggestion chips (AI chat) ── */
  .suggestion-chip {
    @apply bg-primary/10 border border-primary/30 rounded-full px-4 py-2
           text-sm text-blue-400 hover:bg-primary/20 cursor-pointer transition-all;
  }
}

@layer utilities {
  .shadow-card {
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.6), 0 0 0 1px rgba(59, 130, 246, 0.1);
  }

  .shadow-modal {
    box-shadow: 0 10px 40px rgba(0, 0, 0, 0.8), 0 0 0 1px rgba(59, 130, 246, 0.15);
  }
}
```

---

### Animations (CSS + Framer Motion)

#### CSS Keyframes (globals.css)

```css
@keyframes pulse-glow {
  0%, 100% { box-shadow: 0 0 20px hsl(187 100% 50% / 0.3); }
  50% { box-shadow: 0 0 40px hsl(187 100% 50% / 0.6); }
}

@keyframes float {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-10px); }
}

@keyframes shimmer {
  0% { background-position: -200% 0; }
  100% { background-position: 200% 0; }
}

.animate-pulse-glow { animation: pulse-glow 2s ease-in-out infinite; }
.animate-float { animation: float 3s ease-in-out infinite; }
.animate-shimmer {
  background: linear-gradient(90deg, transparent 0%, hsl(217 91% 60% / 0.1) 50%, transparent 100%);
  background-size: 200% 100%;
  animation: shimmer 2s ease-in-out infinite;
}
```

#### Framer Motion Patterns

```tsx
// Staggered fade-up for stat cards and list items
{items.map((item, i) => (
  <motion.div
    key={item.id}
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay: i * 0.1 }}
  >
    ...
  </motion.div>
))}

// Landing page fade-up with custom variants
const fadeUp = {
  hidden: { opacity: 0, y: 30 },
  visible: (i: number) => ({
    opacity: 1, y: 0,
    transition: { delay: i * 0.15, duration: 0.6, ease: 'easeOut' }
  }),
};

// Section scroll-triggered reveal
<motion.div
  initial={{ opacity: 0, y: 20 }}
  whileInView={{ opacity: 1, y: 0 }}
  viewport={{ once: true }}
>

// Hero dashboard image reveal
<motion.div
  initial={{ opacity: 0, y: 60 }}
  animate={{ opacity: 1, y: 0 }}
  transition={{ delay: 0.7, duration: 0.8 }}
>

// Tab content crossfade
<motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>

// Chat message slide-in
<motion.div
  initial={{ opacity: 0, y: 10 }}
  animate={{ opacity: 1, y: 0 }}
>

// Login page form slide-in
<motion.div
  initial={{ opacity: 0, x: 20 }}
  animate={{ opacity: 1, x: 0 }}
>
```

---

### Layout Architecture

#### Dashboard Layout (`src/components/layouts/dashboard-layout.tsx`)

```
┌──────────────────────────────────────────────────────────┐
│                     Full Viewport                         │
│ ┌─────────────┬────────────────────────────────────────┐ │
│ │  Sidebar     │           Main Content                │ │
│ │  (w-60)      │           (flex-1)                    │ │
│ │  lg+ only    │           overflow-auto               │ │
│ │              │                                        │ │
│ │  ┌────────┐  │                                        │ │
│ │  │ Logo   │  │                                        │ │
│ │  │ SubTr. │  │                                        │ │
│ │  └────────┘  │                                        │ │
│ │              │                                        │ │
│ │  Dashboard   │                                        │ │
│ │  Analytics   │                                        │ │
│ │  AI Agent    │                                        │ │
│ │  Settings    │                                        │ │
│ │              │                                        │ │
│ │  ──────────  │                                        │ │
│ │  User Info   │                                        │ │
│ │  Sign Out    │                                        │ │
│ └─────────────┴────────────────────────────────────────┘ │
│                                                           │
│ ┌────────────────── Mobile (<lg) ─────────────────────┐  │
│ │  fixed bottom-0  │  4 icons with 10px labels        │  │
│ └──────────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────────┘
```

**Key implementation details (adapted for Next.js 15):**

```tsx
// src/components/layouts/dashboard-layout.tsx
'use client';

import { ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, BarChart3, Bot, Settings, Zap, LogOut } from 'lucide-react';
import { useClerk } from '@clerk/nextjs';

const navItems = [
  { icon: LayoutDashboard, label: 'Dashboard', path: '/dashboard' },
  { icon: BarChart3, label: 'Analytics', path: '/analytics' },
  { icon: Bot, label: 'AI Agent', path: '/ai-chat' },
  { icon: Settings, label: 'Settings', path: '/settings' },
];

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { signOut } = useClerk();

  return (
    <div className="flex min-h-screen bg-background">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex flex-col w-60 border-r border-border/50 bg-sidebar p-4 shrink-0">
        <Link href="/" className="flex items-center gap-2 px-3 mb-8">
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
            <Zap className="w-4 h-4 text-primary-foreground" />
          </div>
          <span className="text-lg font-bold text-foreground">FinTrack</span>
        </Link>

        <nav className="flex-1 space-y-1">
          {navItems.map(item => {
            const active = pathname === item.path;
            return (
              <Link key={item.path} href={item.path} className={active ? 'nav-item-active' : 'nav-item'}>
                <item.icon className="w-5 h-5" />
                <span className="text-sm font-medium">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* User footer — Clerk user info via useUser() */}
        <div className="border-t border-border/50 pt-4 mt-4">
          {/* Avatar + name + email */}
          <button onClick={() => signOut()} className="nav-item text-destructive hover:text-destructive">
            <LogOut className="w-4 h-4" /> <span className="text-sm">Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Mobile bottom nav — fixed, blurred background */}
      <div className="fixed bottom-0 left-0 right-0 z-50 lg:hidden bg-sidebar border-t border-border/50 backdrop-blur-xl">
        <nav className="flex items-center justify-around h-16">
          {navItems.map(item => {
            const active = pathname === item.path;
            return (
              <Link key={item.path} href={item.path} className="flex flex-col items-center gap-1 px-3 py-1">
                <item.icon className={`w-5 h-5 ${active ? 'text-primary' : 'text-muted-foreground'}`} />
                <span className={`text-[10px] ${active ? 'text-primary font-medium' : 'text-muted-foreground'}`}>
                  {item.label}
                </span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Main content */}
      <main className="flex-1 overflow-auto pb-20 lg:pb-0">
        {children}
      </main>
    </div>
  );
}
```

#### Auth Layout (Login/Signup)

Split-screen: left branding panel (lg+) + right form. Clerk handles the actual auth, but the visual wrapper follows this pattern:

```
┌─────────────────────────────────────────────────────┐
│  ┌──────────────────────┬────────────────────────┐  │
│  │  Branding Panel      │  Auth Form             │  │
│  │  (hidden <lg)        │  (centered, max-w-md)  │  │
│  │                      │                        │  │
│  │  bg-hero-gradient    │  Email input           │  │
│  │  Ambient glow blobs  │  Password input        │  │
│  │  Logo + stat card    │  Submit (glow-blue)    │  │
│  │  Testimonial         │  Google OAuth button   │  │
│  │                      │  Toggle sign-in/up     │  │
│  └──────────────────────┴────────────────────────┘  │
└─────────────────────────────────────────────────────┘
```

---

### Page-by-Page UI Specifications

#### 1. Landing Page (`/`)

**Sections:**
- **Navbar**: fixed top, `bg-background/80 backdrop-blur-xl`, logo left, links center (Features, Pricing), CTA right ("Get Started" with `glow-blue`)
- **Hero**: `bg-hero-gradient` with ambient blur blob (`w-[600px] h-[600px] bg-primary/10 blur-[120px]`), pill badge, `text-5xl md:text-7xl font-extrabold` heading with `text-gradient-hero` on key phrase, subtitle, 2 CTAs (primary + ghost), dashboard preview image with `shadow-modal`
- **Features**: 4-column grid (`lg:grid-cols-4`), `glass-card-hover` cards with icon box (`w-12 h-12 rounded-xl bg-primary/10`), whileInView scroll animation
- **Pricing**: 3-column grid (`md:grid-cols-3`), `glass-card` with popular plan highlighted via `border-primary/40 glow-blue` + floating "Popular" gradient badge, prices in `font-mono`, feature list with emerald check icons
- **Footer**: minimal, logo + copyright

#### 2. Dashboard (`/dashboard`)

**Layout**: `p-6 lg:p-8 space-y-6 max-w-7xl`

**Widgets:**

| Widget | Grid | Pattern |
|--------|------|---------|
| Stat Cards (4) | `grid-cols-1 sm:grid-cols-2 lg:grid-cols-4` | `glass-card p-5 shadow-card`, icon top-right (`w-4 h-4 text-primary`), value in `stat-number text-3xl`, change in `text-xs text-emerald` |
| AI Quick Access | full width | `glass-card p-4 flex`, Bot icon with `animate-pulse-glow`, readonly input, ArrowRight |
| Spending Chart | `lg:col-span-2` (in 3-col grid) | Recharts `<AreaChart>` with gradient fill, dark tooltip (`bg-card border-primary/20 rounded-lg`), `CartesianGrid stroke="rgba(255,255,255,0.05)"`, axes with `#6B7280`, `tickLine={false} axisLine={false}` |
| Categories | 1 col (in 3-col grid) | Progress bars: `h-2 rounded-full bg-secondary` track, colored fill (`bg-primary`, `bg-purple`, `bg-neon`, `bg-emerald`) |
| Upcoming Renewals | `lg:col-span-1` (in 2-col grid) | List items: `p-3 rounded-lg bg-secondary/50 border`, urgent items get `border-amber/30`, avatar square (`w-9 h-9 rounded-lg bg-primary/10`) with first letter |
| AI Insights | `lg:col-span-1` (in 2-col grid) | Cards: savings = `border-emerald/20 bg-emerald/5`, warnings = `border-amber/20 bg-amber/5` |

#### 3. Analytics (`/analytics`)

**Widgets:**

| Widget | Grid | Pattern |
|--------|------|---------|
| Mini Stats (4) | `grid-cols-2 lg:grid-cols-4` | Compact `glass-card p-4`, icon + label row, `stat-number text-2xl` |
| Multi-line Area Chart | full width | Stacked areas for categories (software=primary, streaming=purple, ai=neon), each with own gradient `<defs>`, legend row below chart |
| Donut Chart | `lg:col-span-1` (in 2-col grid) | Recharts `<PieChart>` with `innerRadius={65} outerRadius={95} paddingAngle={3}`, center overlay with total (`stat-number text-2xl`), 2x2 legend grid below |
| Top Spenders | `lg:col-span-1` | Ranked list: number, avatar square, name + thin progress bar (`h-1.5`), price |
| Billing Calendar | full width | 7-column CSS grid, days with renewals get `bg-primary/10 border border-primary/20` + blue dot indicator |

#### 4. AI Chat (`/ai-chat`)

**Layout**: Full height flex column (`h-[calc(100vh)] lg:h-screen`)

```
┌──────────────────────────────────────────────────┐
│  Header: Bot icon (pulse-glow) + title + meta    │  fixed
├──────────────────────────────────────────────────┤
│                                                   │
│  Scrollable messages area (flex-1 overflow-auto) │
│                                                   │
│  ┌─────────────────────────────────────────────┐ │
│  │ AI msg: gradient bg, Sparkles icon, label   │ │
│  │ from-primary/15 to-purple/15                │ │
│  │ border border-primary/20 rounded-bl-sm      │ │
│  └─────────────────────────────────────────────┘ │
│                                                   │
│              ┌────────────────────────────────┐   │
│              │ User msg: bg-secondary         │   │
│              │ rounded-br-sm (right-aligned)  │   │
│              └────────────────────────────────┘   │
│                                                   │
├──────────────────────────────────────────────────┤
│  Suggestion chips (shown only on first message)  │
├──────────────────────────────────────────────────┤
│  Input bar: input-dark + Send button (bg-primary)│
└──────────────────────────────────────────────────┘
```

**Message bubble styles:**

```tsx
// User message
<div className="max-w-[80%] lg:max-w-[70%] p-4 rounded-2xl text-sm leading-relaxed
  bg-secondary text-foreground rounded-br-sm">
  {content}
</div>

// AI message
<div className="max-w-[80%] lg:max-w-[70%] p-4 rounded-2xl text-sm leading-relaxed whitespace-pre-line
  bg-gradient-to-br from-primary/15 to-purple/15 border border-primary/20 text-foreground rounded-bl-sm">
  <div className="flex items-center gap-1.5 mb-2">
    <Sparkles className="w-3.5 h-3.5 text-neon" />
    <span className="text-xs text-neon font-medium">FinTrack AI</span>
  </div>
  {content}  {/* supports **bold** markdown rendering */}
</div>
```

#### 5. Settings (`/settings`)

**Layout**: `p-6 lg:p-8 max-w-3xl space-y-6`

**Tab bar**: `flex gap-1 bg-secondary rounded-lg p-1` with active tab = `bg-primary/20 text-foreground`

**Tabs:**

| Tab | Content |
|-----|---------|
| Account | `glass-card` with avatar circle (`w-16 h-16`), name/email, form inputs (`input-dark`), save button. Danger zone: `border-destructive/20`, export + delete buttons |
| Notifications | Toggle list: label + description, custom toggle button (`w-11 h-6 rounded-full`, active = `bg-primary glow-blue`) |
| Privacy | Password section (last changed info + change button), Connected Accounts (Gmail status with emerald "Connected" text, disconnect link in destructive color) |

---

### Responsive Breakpoints

```
Mobile:     < 1024px  — bottom nav, stacked grids, hidden sidebar
Desktop:    >= 1024px — sidebar (w-60), multi-column grids

Stat cards:   1 col → 2 col (sm:640px) → 4 col (lg:1024px)
Chart grids:  1 col → 2-3 col (lg:1024px)
Pricing:      1 col → 3 col (md:768px)
Features:     1 col → 2 col (md:768px) → 4 col (lg:1024px)
```

---

### Recharts Styling Guide

All charts follow a consistent dark theme:

```tsx
// Tooltip (used on all charts)
<Tooltip
  contentStyle={{
    background: 'hsl(213,30%,10%)',         // card color
    border: '1px solid rgba(59,130,246,0.2)', // primary/20
    borderRadius: '8px',
    color: '#F9FAFB',                         // foreground
  }}
/>

// Grid
<CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />

// Axes
<XAxis stroke="#6B7280" fontSize={12} tickLine={false} axisLine={false} />
<YAxis stroke="#6B7280" fontSize={12} tickLine={false} axisLine={false}
       tickFormatter={v => `$${v}`} />

// Area chart gradient fill pattern
<defs>
  <linearGradient id="gradientId" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0%" stopColor="hsl(...)" stopOpacity={0.3} />
    <stop offset="100%" stopColor="hsl(...)" stopOpacity={0} />
  </linearGradient>
</defs>
<Area type="monotone" stroke="hsl(...)" strokeWidth={2} fill="url(#gradientId)" />

// Color mapping for categories
const chartColors = {
  software:  'hsl(217,91%,60%)',   // primary blue
  streaming: 'hsl(258,90%,66%)',   // purple
  ai_tools:  'hsl(187,100%,50%)',  // neon cyan
  food:      'hsl(160,84%,39%)',   // emerald
  other:     'hsl(38,92%,50%)',    // amber
};
```

---

### Icon System

All icons from **Lucide React** (`lucide-react` package):

| Context | Icons Used |
|---------|-----------|
| Navigation | `LayoutDashboard`, `BarChart3`, `Bot`, `Settings` |
| Branding | `Zap` (logo mark) |
| Stats | `DollarSign`, `CreditCard`, `TrendingUp`, `TrendingDown`, `Activity` |
| Actions | `ArrowRight`, `Send`, `Download`, `Play`, `LogOut` |
| AI/Chat | `Bot`, `Sparkles`, `Lightbulb`, `Brain` |
| Alerts | `Bell`, `Shield` |
| Settings | `User`, `Bell`, `Shield`, `Trash2`, `Eye`, `EyeOff`, `Lock`, `Mail` |
| Features | `Brain`, `TrendingDown`, `Shield`, `Zap` |
| Feedback | `Star`, `Check` |

**Icon sizing convention:**
- Nav icons: `w-5 h-5`
- Inline icons: `w-4 h-4`
- Small inline: `w-3.5 h-3.5`
- Feature cards: `w-6 h-6`

---

### Key shadcn/ui Components Used

These shadcn/ui components should be installed (via `npx shadcn@latest add <name>`):

| Component | Where Used |
|-----------|-----------|
| `button` | All CTAs, form submits |
| `input` | Settings forms (also custom `.input-dark` class) |
| `card` | Can extend for glass-card pattern |
| `badge` | Status indicators (`.badge-emerald`, `.badge-amber`) |
| `dialog` | Confirmation modals (delete account, cancel subscription) |
| `dropdown-menu` | User menu, export options |
| `tabs` | Settings page tab navigation |
| `tooltip` | Icon button hover hints |
| `scroll-area` | Chat message container |
| `separator` | Section dividers |
| `skeleton` | Loading states for all data widgets |
| `sonner` | Toast notifications (renewal alerts, save confirmations) |
| `switch` | Notification toggles in settings |
| `table` | Transaction list view |
| `select` | Category filter, period selector |
| `popover` + `calendar` | Date range picker |
| `sheet` | Mobile sidebar overlay |
| `avatar` | User profile, merchant icons |

---

### Naming Conventions

```
Pages:           src/app/<route>/page.tsx         (server component)
Client wrappers: src/app/<route>/client.tsx        ('use client')
Layouts:         src/components/layouts/*.tsx       ('use client' for nav state)
UI primitives:   src/components/ui/*.tsx            (shadcn — don't modify)
Feature widgets: src/components/dashboard/*.tsx     (StatCards, SpendingChart, etc.)
                 src/components/analytics/*.tsx
                 src/components/chat/*.tsx
                 src/components/settings/*.tsx
Hooks:           src/hooks/use-*.ts                 (use-analytics, use-transactions)
```
