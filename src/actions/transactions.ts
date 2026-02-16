"use server";

import { revalidatePath } from "next/cache";
import { createServerClient } from "@/lib/supabase/server";
import { getUserId } from "@/lib/get-user";
import { transactionSchema } from "@/lib/validators";
import type { Transaction, TransactionCategory, PaymentMode } from "@/types/database";

export interface TransactionFilters {
  category?: TransactionCategory | null;
  type?: Transaction["type"] | null;
  payment_mode?: PaymentMode | null;
  search?: string;
  page?: number;
  pageSize?: number;
}

export async function getTransactions(filters: TransactionFilters = {}) {
  const supabase = await createServerClient();
  const userId = await getUserId();
  const { category, type, payment_mode, search, page = 1, pageSize = 20 } = filters;

  let query = supabase
    .from("transactions")
    .select("*", { count: "exact" })
    .eq("user_id", userId)
    .order("transaction_date", { ascending: false });

  if (category) query = query.eq("category", category);
  if (type) query = query.eq("type", type);
  if (payment_mode) query = query.eq("payment_mode", payment_mode);
  if (search) query = query.ilike("merchant", `%${search}%`);

  const from = (page - 1) * pageSize;
  query = query.range(from, from + pageSize - 1);

  const { data, error, count } = await query;
  if (error) throw new Error(error.message);

  return {
    transactions: (data ?? []) as Transaction[],
    total: count ?? 0,
    page,
    pageSize,
  };
}

export async function createTransaction(formData: unknown) {
  const parsed = transactionSchema.safeParse(formData);
  if (!parsed.success) {
    return { error: parsed.error.flatten().fieldErrors };
  }

  const supabase = await createServerClient();
  const userId = await getUserId();

  const { error } = await supabase.from("transactions").insert({
    user_id: userId,
    merchant: parsed.data.merchant,
    amount: parsed.data.amount,
    type: parsed.data.type,
    category: parsed.data.category ?? null,
    transaction_date: parsed.data.transaction_date,
    description: parsed.data.description ?? null,
    payment_mode: parsed.data.payment_mode ?? null,
    payment_source: parsed.data.payment_source ?? null,
    source: "manual",
  });

  if (error) return { error: { _form: [error.message] } };

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/transactions");
  revalidatePath("/dashboard/analytics");
  return { success: true };
}

export async function updateTransaction(id: string, formData: unknown) {
  const parsed = transactionSchema.safeParse(formData);
  if (!parsed.success) {
    return { error: parsed.error.flatten().fieldErrors };
  }

  const supabase = await createServerClient();
  const userId = await getUserId();

  const { error } = await supabase
    .from("transactions")
    .update({
      merchant: parsed.data.merchant,
      amount: parsed.data.amount,
      type: parsed.data.type,
      category: parsed.data.category ?? null,
      transaction_date: parsed.data.transaction_date,
      description: parsed.data.description ?? null,
      payment_mode: parsed.data.payment_mode ?? null,
      payment_source: parsed.data.payment_source ?? null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .eq("user_id", userId);

  if (error) return { error: { _form: [error.message] } };

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/transactions");
  revalidatePath("/dashboard/analytics");
  return { success: true };
}

export async function deleteTransaction(id: string) {
  const supabase = await createServerClient();
  const userId = await getUserId();

  const { error } = await supabase
    .from("transactions")
    .delete()
    .eq("id", id)
    .eq("user_id", userId);

  if (error) return { error: error.message };

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/transactions");
  revalidatePath("/dashboard/analytics");
  return { success: true };
}
