import type { TransactionCategory, PaymentMode } from "@/types/database";

export const CATEGORY_LABELS: Record<TransactionCategory, string> = {
  streaming: "Streaming",
  music: "Music",
  gaming: "Gaming",
  software: "Software",
  cloud_storage: "Cloud Storage",
  productivity: "Productivity",
  news_media: "News & Media",
  fitness: "Fitness",
  food_delivery: "Food Delivery",
  groceries: "Groceries",
  transportation: "Transportation",
  shopping: "Shopping",
  insurance: "Insurance",
  utilities: "Utilities",
  education: "Education",
  finance: "Finance",
  health: "Health",
  communication: "Communication",
  other: "Other",
};

export const BILLING_CYCLE_LABELS: Record<string, string> = {
  weekly: "Weekly",
  monthly: "Monthly",
  quarterly: "Quarterly",
  yearly: "Yearly",
};

export const SUBSCRIPTION_STATUS_LABELS: Record<string, string> = {
  active: "Active",
  paused: "Paused",
  cancelled: "Cancelled",
  trial: "Trial",
};

export const PAYMENT_MODE_LABELS: Record<PaymentMode, string> = {
  upi: "UPI",
  credit_card: "Credit Card",
  debit_card: "Debit Card",
  net_banking: "Net Banking",
  wallet: "Wallet",
  auto_debit: "Auto-Debit",
  other: "Other",
};

export const TRANSACTION_TYPE_LABELS: Record<string, string> = {
  subscription: "Subscription",
  one_time: "One-time",
  recurring: "Recurring",
  refund: "Refund",
};

export const CURRENCIES = [
  { value: "USD", label: "USD ($)" },
  { value: "EUR", label: "EUR (\u20ac)" },
  { value: "GBP", label: "GBP (\u00a3)" },
  { value: "CAD", label: "CAD (C$)" },
  { value: "AUD", label: "AUD (A$)" },
  { value: "INR", label: "INR (\u20b9)" },
  { value: "JPY", label: "JPY (\u00a5)" },
];

export const TIMEZONES = [
  { value: "America/New_York", label: "Eastern (ET)" },
  { value: "America/Chicago", label: "Central (CT)" },
  { value: "America/Denver", label: "Mountain (MT)" },
  { value: "America/Los_Angeles", label: "Pacific (PT)" },
  { value: "America/Anchorage", label: "Alaska (AKT)" },
  { value: "Pacific/Honolulu", label: "Hawaii (HST)" },
  { value: "Europe/London", label: "London (GMT)" },
  { value: "Europe/Paris", label: "Paris (CET)" },
  { value: "Asia/Tokyo", label: "Tokyo (JST)" },
  { value: "Asia/Kolkata", label: "India (IST)" },
  { value: "Australia/Sydney", label: "Sydney (AEST)" },
];
