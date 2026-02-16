import { z } from "zod";

export const transactionSchema = z.object({
  merchant: z.string().min(1, "Merchant name is required").max(100),
  amount: z.coerce.number().positive("Amount must be positive"),
  type: z.enum(["subscription", "one_time", "recurring", "refund"]),
  category: z.enum([
    "streaming", "music", "gaming", "software", "cloud_storage",
    "productivity", "news_media", "fitness", "food_delivery", "groceries",
    "transportation", "shopping", "insurance", "utilities",
    "education", "finance", "health", "communication", "other",
  ]).nullable().optional(),
  transaction_date: z.string().min(1, "Date is required"),
  description: z.string().max(500).nullable().optional(),
  payment_mode: z.enum(["upi", "credit_card", "debit_card", "net_banking", "wallet", "auto_debit", "other"]).nullable().optional(),
  payment_source: z.string().max(200).nullable().optional(),
});

export const subscriptionSchema = z.object({
  name: z.string().min(1, "Subscription name is required").max(100),
  merchant: z.string().min(1, "Merchant name is required").max(100),
  amount: z.coerce.number().positive("Amount must be positive"),
  billing_cycle: z.enum(["weekly", "monthly", "quarterly", "yearly"]),
  next_billing_date: z.string().nullable().optional(),
  category: z.enum([
    "streaming", "music", "gaming", "software", "cloud_storage",
    "productivity", "news_media", "fitness", "food_delivery", "groceries",
    "transportation", "shopping", "insurance", "utilities",
    "education", "finance", "health", "communication", "other",
  ]).nullable().optional(),
  status: z.enum(["active", "paused", "cancelled", "trial"]),
  cancellation_url: z.string().url().nullable().optional().or(z.literal("")),
  notes: z.string().max(500).nullable().optional(),
});

export const preferencesSchema = z.object({
  currency: z.string().min(1),
  timezone: z.string().min(1),
  monthly_budget: z.coerce.number().nonnegative().nullable().optional(),
  notification_email: z.boolean(),
  notification_push: z.boolean(),
  notification_renewal_days: z.coerce.number().int().min(1).max(30),
  notification_budget_threshold: z.coerce.number().min(0).max(1),
});
