"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@clerk/nextjs/server";
import { createAdminClient } from "@/lib/supabase/server";
import { getAuthedClient, refreshAccessToken } from "@/lib/gmail";
import { parseReceipt, extractEmailBody } from "@/lib/receipt-parser";
import type { GmailSyncProgress } from "@/types/database";

function getNextBillingDate(lastDate: string, cycle: string): string {
  const date = new Date(lastDate);
  switch (cycle) {
    case "weekly": date.setDate(date.getDate() + 7); break;
    case "monthly": date.setMonth(date.getMonth() + 1); break;
    case "quarterly": date.setMonth(date.getMonth() + 3); break;
    case "yearly": date.setFullYear(date.getFullYear() + 1); break;
  }
  return date.toISOString().split("T")[0];
}

export async function getGmailStatus() {
  const { userId } = await auth();
  if (!userId) return { connected: false, connectedAt: null, receiptCount: 0, syncStatus: "idle" as const, syncProgress: {} as GmailSyncProgress, lastSyncedAt: null };

  const admin = createAdminClient();
  const { data: user } = await admin
    .from("users")
    .select("id, gmail_access_token, gmail_connected_at, gmail_sync_status, gmail_sync_progress, gmail_last_synced_at")
    .eq("clerk_id", userId)
    .single();

  if (!user || !user.gmail_access_token) {
    return { connected: false, connectedAt: null, receiptCount: 0, syncStatus: "idle" as const, syncProgress: {} as GmailSyncProgress, lastSyncedAt: null };
  }

  const { count } = await admin
    .from("email_receipts")
    .select("*", { count: "exact", head: true })
    .eq("user_id", user.id);

  return {
    connected: true,
    connectedAt: user.gmail_connected_at,
    receiptCount: count ?? 0,
    syncStatus: (user.gmail_sync_status ?? "idle") as string,
    syncProgress: (user.gmail_sync_progress ?? {}) as GmailSyncProgress,
    lastSyncedAt: user.gmail_last_synced_at as string | null,
  };
}

export async function getGmailSyncStatus() {
  const { userId } = await auth();
  if (!userId) return { status: "idle", progress: {} as GmailSyncProgress, lastSyncedAt: null };

  const admin = createAdminClient();
  const { data: user } = await admin
    .from("users")
    .select("gmail_sync_status, gmail_sync_progress, gmail_last_synced_at")
    .eq("clerk_id", userId)
    .single();

  if (!user) return { status: "idle", progress: {} as GmailSyncProgress, lastSyncedAt: null };

  return {
    status: (user.gmail_sync_status ?? "idle") as string,
    progress: (user.gmail_sync_progress ?? {}) as GmailSyncProgress,
    lastSyncedAt: user.gmail_last_synced_at as string | null,
  };
}

export async function syncGmailReceipts() {
  const { userId } = await auth();
  if (!userId) return { error: "Not authenticated" };

  const admin = createAdminClient();
  const { data: user } = await admin
    .from("users")
    .select("id, gmail_access_token, gmail_refresh_token")
    .eq("clerk_id", userId)
    .single();

  if (!user?.gmail_access_token || !user?.gmail_refresh_token) {
    return { error: "Gmail not connected" };
  }

  // Refresh the access token to ensure it's valid
  let accessToken = user.gmail_access_token;
  try {
    const newToken = await refreshAccessToken(user.gmail_refresh_token);
    if (newToken) {
      accessToken = newToken;
      await admin
        .from("users")
        .update({ gmail_access_token: newToken, updated_at: new Date().toISOString() })
        .eq("id", user.id);
    }
  } catch {
    // Token refresh failed — try with existing token
  }

  const gmail = getAuthedClient(accessToken, user.gmail_refresh_token);

  let imported = 0;
  let skipped = 0;
  let failed = 0;

  try {
    // Search for receipts, subscriptions, and known services
    const queries = [
      "subject:(receipt OR invoice OR \"payment confirmation\" OR \"order confirmation\" OR subscription OR renewal OR billing OR charged) -subject:(OTP OR verify OR verification OR \"reset password\" OR shipped OR \"out for delivery\") newer_than:180d",
      "from:(netflix OR hotstar OR amazon OR playstation OR spotify OR youtube OR google OR apple OR disney OR jio OR airtel OR swiggy OR zomato OR flipkart OR myntra OR paytm OR phonepe OR gpay OR razorpay) newer_than:180d",
      "{category:updates category:promotions} subject:(receipt OR invoice OR payment OR subscription OR renewal OR billing) newer_than:180d",
      "from:(hdfcbank OR icicibank OR sbi OR axisbank OR kotak OR yesbank OR pnb OR bobfinancial OR indusind OR idfc OR rbl OR federalbank OR iob OR canarabank OR unionbankofindia OR bandhanbank) subject:(debited OR debit OR transaction OR payment OR spent OR charged OR withdrawn) newer_than:180d",
      "subject:(credit card statement OR card payment OR credit card bill OR card due OR payment due OR statement ready OR credit card payment) newer_than:180d",
    ];

    const allMessageIds: { id: string }[] = [];
    for (const q of queries) {
      const listRes = await gmail.users.messages.list({
        userId: "me",
        q,
        maxResults: 100,
      });
      for (const msg of listRes.data.messages ?? []) {
        if (msg.id && !allMessageIds.some((m) => m.id === msg.id)) {
          allMessageIds.push({ id: msg.id });
        }
      }
    }

    const messageIds = allMessageIds;
    if (messageIds.length === 0) {
      return { imported: 0, skipped: 0, failed: 0 };
    }

    // Check which messages we already have
    const gmailIds = messageIds.map((m) => m.id);
    const { data: existing } = await admin
      .from("email_receipts")
      .select("gmail_message_id")
      .eq("user_id", user.id)
      .in("gmail_message_id", gmailIds);

    const existingIds = new Set((existing ?? []).map((r) => r.gmail_message_id));

    for (const msg of messageIds) {
      if (!msg.id || existingIds.has(msg.id)) {
        skipped++;
        continue;
      }

      try {
        const detail = await gmail.users.messages.get({
          userId: "me",
          id: msg.id,
          format: "full",
        });

        const headers = detail.data.payload?.headers ?? [];
        const getHeader = (name: string) =>
          headers.find((h) => h.name?.toLowerCase() === name.toLowerCase())?.value ?? "";

        const emailData = {
          subject: getHeader("Subject"),
          from: getHeader("From"),
          snippet: detail.data.snippet ?? "",
          body: extractEmailBody(detail.data.payload),
          receivedAt: getHeader("Date"),
        };

        const { parsed, isFinancial } = await parseReceipt(emailData);

        // Rate limit: small delay between processing emails
        await new Promise((r) => setTimeout(r, 200));

        // Non-financial email — store as skipped, no transaction
        if (!isFinancial) {
          await admin.from("email_receipts").insert({
            user_id: user.id,
            gmail_message_id: msg.id,
            from_address: emailData.from,
            subject: emailData.subject,
            received_at: emailData.receivedAt
              ? new Date(emailData.receivedAt).toISOString()
              : new Date().toISOString(),
            merchant: null,
            amount: null,
            currency: "INR",
            parsed_data: parsed as unknown as Record<string, unknown>,
            processing_status: "skipped",
          });
          skipped++;
          continue;
        }

        // Insert email receipt
        const { data: receipt, error: receiptError } = await admin
          .from("email_receipts")
          .insert({
            user_id: user.id,
            gmail_message_id: msg.id,
            from_address: emailData.from,
            subject: emailData.subject,
            received_at: emailData.receivedAt
              ? new Date(emailData.receivedAt).toISOString()
              : new Date().toISOString(),
            merchant: parsed.merchant,
            amount: parsed.amount,
            currency: parsed.currency,
            parsed_data: parsed as unknown as Record<string, unknown>,
            processing_status: parsed.amount ? "processed" : "failed",
          })
          .select("id")
          .single();

        if (receiptError) {
          failed++;
          continue;
        }

        // Auto-create transaction + subscription if we got merchant + amount
        if (parsed.merchant && parsed.amount && receipt) {
          const transactionDate = emailData.receivedAt
            ? new Date(emailData.receivedAt).toISOString().split("T")[0]
            : new Date().toISOString().split("T")[0];

          let subscriptionId: string | null = null;

          // Create or update subscription if detected
          if (parsed.isSubscription) {
            // Check if subscription already exists for this merchant
            const { data: existingSub } = await admin
              .from("subscriptions")
              .select("id")
              .eq("user_id", user.id)
              .ilike("merchant", `%${parsed.merchant}%`)
              .eq("status", "active")
              .limit(1)
              .single();

            if (existingSub) {
              // Update existing subscription amount if changed
              await admin
                .from("subscriptions")
                .update({
                  amount: parsed.amount,
                  currency: parsed.currency,
                  updated_at: new Date().toISOString(),
                })
                .eq("id", existingSub.id);
              subscriptionId = existingSub.id;
            } else {
              // Create new subscription
              const { data: newSub } = await admin
                .from("subscriptions")
                .insert({
                  user_id: user.id,
                  name: parsed.merchant,
                  merchant: parsed.merchant,
                  amount: parsed.amount,
                  currency: parsed.currency,
                  billing_cycle: parsed.billingCycle || "monthly",
                  category: parsed.category || null,
                  status: "active",
                  detected_via: "email",
                  next_billing_date: getNextBillingDate(transactionDate, parsed.billingCycle || "monthly"),
                })
                .select("id")
                .single();

              if (newSub) subscriptionId = newSub.id;
            }
          }

          const { data: txn } = await admin
            .from("transactions")
            .insert({
              user_id: user.id,
              merchant: parsed.merchant,
              amount: parsed.amount,
              currency: parsed.currency,
              type: parsed.isSubscription ? "subscription" : "one_time",
              category: parsed.category || null,
              transaction_date: transactionDate,
              source: "email",
              subscription_id: subscriptionId,
              description: `From email: ${emailData.subject}`,
            })
            .select("id")
            .single();

          if (txn) {
            await admin
              .from("email_receipts")
              .update({ transaction_id: txn.id })
              .eq("id", receipt.id);
          }
        }

        imported++;
      } catch {
        failed++;
      }
    }
  } catch (err) {
    console.error("Gmail sync error:", err);
    return { error: "Failed to fetch emails from Gmail" };
  }

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/transactions");
  revalidatePath("/dashboard/subscriptions");
  revalidatePath("/dashboard/analytics");
  revalidatePath("/dashboard/settings");

  return { imported, skipped, failed };
}

export async function disconnectGmail() {
  const { userId } = await auth();
  if (!userId) return { error: "Not authenticated" };

  const admin = createAdminClient();

  // Get user id first
  const { data: user } = await admin
    .from("users")
    .select("id")
    .eq("clerk_id", userId)
    .single();

  if (!user) return { error: "User not found" };

  // Clear tokens
  await admin
    .from("users")
    .update({
      gmail_access_token: null,
      gmail_refresh_token: null,
      gmail_connected_at: null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", user.id);

  // Delete email-sourced data
  await admin
    .from("email_receipts")
    .delete()
    .eq("user_id", user.id);

  await admin
    .from("transactions")
    .delete()
    .eq("user_id", user.id)
    .eq("source", "email");

  await admin
    .from("subscriptions")
    .delete()
    .eq("user_id", user.id)
    .eq("detected_via", "email");

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/transactions");
  revalidatePath("/dashboard/subscriptions");
  revalidatePath("/dashboard/analytics");
  revalidatePath("/dashboard/settings");
  return { success: true };
}
