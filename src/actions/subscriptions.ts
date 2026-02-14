"use server";

import { revalidatePath } from "next/cache";
import { createServerClient } from "@/lib/supabase/server";
import { getUserId } from "@/lib/get-user";
import { subscriptionSchema } from "@/lib/validators";
import type { Subscription } from "@/types/database";

export interface SubscriptionFilters {
  status?: Subscription["status"] | null;
  category?: string | null;
}

export async function getSubscriptions(filters: SubscriptionFilters = {}) {
  const supabase = await createServerClient();
  const userId = await getUserId();
  const { status, category } = filters;

  let query = supabase
    .from("subscriptions")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (status) query = query.eq("status", status);
  if (category) query = query.eq("category", category);

  const { data, error } = await query;
  if (error) throw new Error(error.message);

  return (data ?? []) as Subscription[];
}

export async function createSubscription(formData: unknown) {
  const parsed = subscriptionSchema.safeParse(formData);
  if (!parsed.success) {
    return { error: parsed.error.flatten().fieldErrors };
  }

  const supabase = await createServerClient();
  const userId = await getUserId();

  const { error } = await supabase.from("subscriptions").insert({
    user_id: userId,
    name: parsed.data.name,
    merchant: parsed.data.merchant,
    amount: parsed.data.amount,
    billing_cycle: parsed.data.billing_cycle,
    next_billing_date: parsed.data.next_billing_date || null,
    category: parsed.data.category ?? null,
    status: parsed.data.status,
    cancellation_url: parsed.data.cancellation_url || null,
    notes: parsed.data.notes ?? null,
    detected_via: "manual",
  });

  if (error) return { error: { _form: [error.message] } };

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/subscriptions");
  revalidatePath("/dashboard/analytics");
  return { success: true };
}

export async function updateSubscription(id: string, formData: unknown) {
  const parsed = subscriptionSchema.safeParse(formData);
  if (!parsed.success) {
    return { error: parsed.error.flatten().fieldErrors };
  }

  const supabase = await createServerClient();
  const userId = await getUserId();

  const { error } = await supabase
    .from("subscriptions")
    .update({
      name: parsed.data.name,
      merchant: parsed.data.merchant,
      amount: parsed.data.amount,
      billing_cycle: parsed.data.billing_cycle,
      next_billing_date: parsed.data.next_billing_date || null,
      category: parsed.data.category ?? null,
      status: parsed.data.status,
      cancellation_url: parsed.data.cancellation_url || null,
      notes: parsed.data.notes ?? null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .eq("user_id", userId);

  if (error) return { error: { _form: [error.message] } };

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/subscriptions");
  revalidatePath("/dashboard/analytics");
  return { success: true };
}

export async function deleteSubscription(id: string) {
  const supabase = await createServerClient();
  const userId = await getUserId();

  const { error } = await supabase
    .from("subscriptions")
    .delete()
    .eq("id", id)
    .eq("user_id", userId);

  if (error) return { error: error.message };

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/subscriptions");
  revalidatePath("/dashboard/analytics");
  return { success: true };
}
