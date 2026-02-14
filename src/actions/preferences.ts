"use server";

import { revalidatePath } from "next/cache";
import { createServerClient } from "@/lib/supabase/server";
import { getUserId } from "@/lib/get-user";
import { preferencesSchema } from "@/lib/validators";
import type { UserPreferences } from "@/types/database";

const DEFAULT_PREFERENCES: Omit<UserPreferences, "id" | "user_id" | "created_at" | "updated_at"> = {
  monthly_budget: null,
  category_budgets: {},
  notification_email: true,
  notification_push: true,
  notification_renewal_days: 3,
  notification_budget_threshold: 0.8,
  currency: "USD",
  timezone: "America/New_York",
};

export async function getPreferences(): Promise<UserPreferences> {
  const supabase = await createServerClient();
  const userId = await getUserId();

  const { data, error } = await supabase
    .from("user_preferences")
    .select("*")
    .eq("user_id", userId)
    .single();

  if (error || !data) {
    return {
      id: "",
      user_id: userId,
      ...DEFAULT_PREFERENCES,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
  }

  return data as UserPreferences;
}

export async function updatePreferences(formData: unknown) {
  const parsed = preferencesSchema.safeParse(formData);
  if (!parsed.success) {
    return { error: parsed.error.flatten().fieldErrors };
  }

  const supabase = await createServerClient();
  const userId = await getUserId();

  const values = {
    user_id: userId,
    currency: parsed.data.currency,
    timezone: parsed.data.timezone,
    monthly_budget: parsed.data.monthly_budget ?? null,
    notification_email: parsed.data.notification_email,
    notification_push: parsed.data.notification_push,
    notification_renewal_days: parsed.data.notification_renewal_days,
    notification_budget_threshold: parsed.data.notification_budget_threshold,
    updated_at: new Date().toISOString(),
  };

  const { error } = await supabase
    .from("user_preferences")
    .upsert(values, { onConflict: "user_id" });

  if (error) return { error: { _form: [error.message] } };

  revalidatePath("/dashboard/settings");
  return { success: true };
}
