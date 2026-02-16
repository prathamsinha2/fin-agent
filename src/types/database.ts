export type PaymentMode = "upi" | "credit_card" | "debit_card" | "net_banking" | "wallet" | "auto_debit" | "other";

export type TransactionCategory =
  | "streaming"
  | "music"
  | "gaming"
  | "software"
  | "cloud_storage"
  | "productivity"
  | "news_media"
  | "fitness"
  | "food_delivery"
  | "groceries"
  | "transportation"
  | "shopping"
  | "insurance"
  | "utilities"
  | "education"
  | "finance"
  | "health"
  | "communication"
  | "other";

export interface GmailSyncProgress {
  phase?: "fetching" | "processing" | "done";
  total?: number;
  processed?: number;
  imported?: number;
  skipped?: number;
  failed?: number;
  started_at?: string;
  error?: string;
  logs?: string[];
}

export interface User {
  id: string;
  clerk_id: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
  avatar_url: string | null;
  gmail_access_token: string | null;
  gmail_refresh_token: string | null;
  gmail_connected_at: string | null;
  gmail_sync_status: string;
  gmail_sync_progress: GmailSyncProgress;
  gmail_last_synced_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Transaction {
  id: string;
  user_id: string;
  merchant: string;
  amount: number;
  currency: string;
  category: TransactionCategory | null;
  type: "subscription" | "one_time" | "recurring" | "refund";
  description: string | null;
  transaction_date: string;
  source: "manual" | "email" | "ai_detected";
  payment_mode: PaymentMode | null;
  payment_source: string | null;
  subscription_id: string | null;
  ai_confidence: number | null;
  ai_category_suggestion: string | null;
  ai_processed_at: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface Subscription {
  id: string;
  user_id: string;
  name: string;
  merchant: string;
  amount: number;
  currency: string;
  billing_cycle: "weekly" | "monthly" | "quarterly" | "yearly";
  next_billing_date: string | null;
  category: TransactionCategory | null;
  status: "active" | "paused" | "cancelled" | "trial";
  detected_via: "manual" | "email" | "ai";
  cancellation_url: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface EmailReceipt {
  id: string;
  user_id: string;
  gmail_message_id: string;
  from_address: string;
  subject: string;
  received_at: string;
  merchant: string | null;
  amount: number | null;
  currency: string;
  parsed_data: Record<string, unknown>;
  transaction_id: string | null;
  processing_status: "pending" | "processed" | "failed" | "skipped";
  created_at: string;
}

export interface SpendingAnalytics {
  id: string;
  user_id: string;
  period_type: "daily" | "weekly" | "monthly" | "yearly";
  period_start: string;
  period_end: string;
  total_spend: number;
  subscription_spend: number;
  one_time_spend: number;
  category_breakdown: Record<string, number>;
  transaction_count: number;
  top_merchants: { name: string; amount: number }[];
  ai_insights: { type: string; message: string }[];
  created_at: string;
  updated_at: string;
}

export interface AIConversation {
  id: string;
  user_id: string;
  title: string | null;
  messages: { role: "user" | "assistant"; content: string; timestamp: string }[];
  model: string;
  token_count: number;
  created_at: string;
  updated_at: string;
}

export interface UserPreferences {
  id: string;
  user_id: string;
  monthly_budget: number | null;
  category_budgets: Record<string, number>;
  notification_email: boolean;
  notification_push: boolean;
  notification_renewal_days: number;
  notification_budget_threshold: number;
  currency: string;
  timezone: string;
  created_at: string;
  updated_at: string;
}

export interface MerchantCategory {
  id: string;
  merchant_name: string;
  normalized_name: string;
  category: TransactionCategory;
  confidence: number;
  source: "ai" | "user" | "system";
  usage_count: number;
  created_at: string;
  updated_at: string;
}
