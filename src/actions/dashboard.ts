"use server";

import { createServerClient } from "@/lib/supabase/server";
import { getUserId } from "@/lib/get-user";
import type { Transaction } from "@/types/database";

export async function getDashboardMetrics() {
  const supabase = await createServerClient();
  const userId = await getUserId();

  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split("T")[0];
  const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().split("T")[0];
  const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1).toISOString().split("T")[0];
  const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0).toISOString().split("T")[0];

  const [thisMonthResult, lastMonthResult] = await Promise.all([
    supabase
      .from("transactions")
      .select("amount")
      .eq("user_id", userId)
      .gte("transaction_date", startOfMonth)
      .lte("transaction_date", endOfMonth)
      .neq("type", "refund"),
    supabase
      .from("transactions")
      .select("amount")
      .eq("user_id", userId)
      .gte("transaction_date", startOfLastMonth)
      .lte("transaction_date", endOfLastMonth)
      .neq("type", "refund"),
  ]);

  const thisMonthTxns = thisMonthResult.data ?? [];
  const lastMonthTxns = lastMonthResult.data ?? [];

  const totalSpending = thisMonthTxns.reduce((sum, t) => sum + Number(t.amount), 0);
  const transactionCount = thisMonthTxns.length;
  const avgTransaction = transactionCount > 0 ? totalSpending / transactionCount : 0;

  const lastMonthSpending = lastMonthTxns.reduce((sum, t) => sum + Number(t.amount), 0);
  const monthOverMonthChange =
    lastMonthSpending > 0
      ? ((totalSpending - lastMonthSpending) / lastMonthSpending) * 100
      : 0;

  return { totalSpending, transactionCount, avgTransaction, monthOverMonthChange };
}

export async function getRecentTransactions(limit = 5) {
  const supabase = await createServerClient();
  const userId = await getUserId();

  const { data, error } = await supabase
    .from("transactions")
    .select("*")
    .eq("user_id", userId)
    .order("transaction_date", { ascending: false })
    .limit(limit);

  if (error) {
    console.error("getRecentTransactions error:", error.message);
    return [] as Transaction[];
  }
  return (data ?? []) as Transaction[];
}

export async function getSpendingByMonth(months = 6) {
  const supabase = await createServerClient();
  const userId = await getUserId();

  const now = new Date();
  const startDate = new Date(now.getFullYear(), now.getMonth() - months + 1, 1)
    .toISOString()
    .split("T")[0];

  const { data, error } = await supabase
    .from("transactions")
    .select("amount, transaction_date, type")
    .eq("user_id", userId)
    .gte("transaction_date", startDate)
    .neq("type", "refund")
    .order("transaction_date", { ascending: true });

  if (error) {
    console.error("getSpendingByMonth error:", error.message);
  }

  const monthlyMap = new Map<string, number>();
  for (let i = 0; i < months; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - months + 1 + i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    monthlyMap.set(key, 0);
  }

  for (const t of data ?? []) {
    const date = new Date(t.transaction_date);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    if (monthlyMap.has(key)) {
      monthlyMap.set(key, (monthlyMap.get(key) ?? 0) + Number(t.amount));
    }
  }

  return Array.from(monthlyMap.entries()).map(([month, amount]) => {
    const [year, m] = month.split("-");
    const date = new Date(Number(year), Number(m) - 1);
    return {
      month: date.toLocaleDateString("en-US", { month: "short" }),
      amount: Math.round(amount * 100) / 100,
    };
  });
}

export async function getSpendingByCategory() {
  const supabase = await createServerClient();
  const userId = await getUserId();

  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split("T")[0];

  const { data, error } = await supabase
    .from("transactions")
    .select("amount, category")
    .eq("user_id", userId)
    .gte("transaction_date", startOfMonth)
    .neq("type", "refund");

  if (error) {
    console.error("getSpendingByCategory error:", error.message);
  }

  const categoryMap = new Map<string, number>();
  for (const t of data ?? []) {
    const cat = t.category || "other";
    categoryMap.set(cat, (categoryMap.get(cat) ?? 0) + Number(t.amount));
  }

  return Array.from(categoryMap.entries())
    .map(([category, amount]) => ({
      category,
      amount: Math.round(amount * 100) / 100,
    }))
    .sort((a, b) => b.amount - a.amount);
}

export async function getMonthlyComparison(months = 6) {
  const supabase = await createServerClient();
  const userId = await getUserId();

  const now = new Date();
  const startDate = new Date(now.getFullYear(), now.getMonth() - months + 1, 1)
    .toISOString()
    .split("T")[0];

  const { data, error } = await supabase
    .from("transactions")
    .select("amount, transaction_date, type")
    .eq("user_id", userId)
    .gte("transaction_date", startDate)
    .neq("type", "refund")
    .order("transaction_date", { ascending: true });

  if (error) {
    console.error("getMonthlyComparison error:", error.message);
  }

  const monthlyMap = new Map<string, { subscription: number; one_time: number }>();
  for (let i = 0; i < months; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - months + 1 + i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    monthlyMap.set(key, { subscription: 0, one_time: 0 });
  }

  for (const t of data ?? []) {
    const date = new Date(t.transaction_date);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    const entry = monthlyMap.get(key);
    if (entry) {
      if (t.type === "subscription" || t.type === "recurring") {
        entry.subscription += Number(t.amount);
      } else {
        entry.one_time += Number(t.amount);
      }
    }
  }

  return Array.from(monthlyMap.entries()).map(([month, amounts]) => {
    const [year, m] = month.split("-");
    const date = new Date(Number(year), Number(m) - 1);
    return {
      month: date.toLocaleDateString("en-US", { month: "short" }),
      subscription: Math.round(amounts.subscription * 100) / 100,
      one_time: Math.round(amounts.one_time * 100) / 100,
    };
  });
}
