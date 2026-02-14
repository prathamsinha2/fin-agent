import { revalidatePath } from "next/cache";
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

async function updateProgress(userId: string, progress: GmailSyncProgress) {
  const admin = createAdminClient();
  await admin
    .from("users")
    .update({ gmail_sync_progress: progress })
    .eq("id", userId);
}

export async function runGmailSync(userId: string) {
  const admin = createAdminClient();

  // Get user tokens
  const { data: user } = await admin
    .from("users")
    .select("gmail_access_token, gmail_refresh_token")
    .eq("id", userId)
    .single();

  if (!user?.gmail_access_token || !user?.gmail_refresh_token) {
    await admin.from("users").update({
      gmail_sync_status: "failed",
      gmail_sync_progress: { error: "Gmail not connected" } satisfies GmailSyncProgress,
    }).eq("id", userId);
    return;
  }

  // Refresh the access token
  let accessToken = user.gmail_access_token;
  try {
    const newToken = await refreshAccessToken(user.gmail_refresh_token);
    if (newToken) {
      accessToken = newToken;
      await admin
        .from("users")
        .update({ gmail_access_token: newToken, updated_at: new Date().toISOString() })
        .eq("id", userId);
    }
  } catch {
    // Token refresh failed — try with existing token
  }

  const gmail = getAuthedClient(accessToken, user.gmail_refresh_token);

  let imported = 0;
  let skipped = 0;
  let failed = 0;

  try {
    // Update phase to fetching
    await updateProgress(userId, {
      phase: "fetching",
      total: 0,
      processed: 0,
      imported: 0,
      skipped: 0,
      failed: 0,
      started_at: new Date().toISOString(),
    });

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
      await admin.from("users").update({
        gmail_sync_status: "completed",
        gmail_sync_progress: {
          phase: "done",
          total: 0, processed: 0, imported: 0, skipped: 0, failed: 0,
          started_at: new Date().toISOString(),
        } satisfies GmailSyncProgress,
        gmail_last_synced_at: new Date().toISOString(),
      }).eq("id", userId);
      return;
    }

    // Check which messages we already have
    const gmailIds = messageIds.map((m) => m.id);
    const { data: existing } = await admin
      .from("email_receipts")
      .select("gmail_message_id")
      .eq("user_id", userId)
      .in("gmail_message_id", gmailIds);

    const existingIds = new Set((existing ?? []).map((r) => r.gmail_message_id));
    const total = messageIds.length;

    // Update to processing phase with total
    await updateProgress(userId, {
      phase: "processing",
      total,
      processed: 0,
      imported: 0,
      skipped: 0,
      failed: 0,
      started_at: new Date().toISOString(),
    });

    for (let i = 0; i < messageIds.length; i++) {
      const msg = messageIds[i];

      if (!msg.id || existingIds.has(msg.id)) {
        skipped++;
        // Write progress every 10 emails
        if ((i + 1) % 10 === 0 || i === messageIds.length - 1) {
          await updateProgress(userId, {
            phase: "processing",
            total,
            processed: i + 1,
            imported,
            skipped,
            failed,
            started_at: new Date().toISOString(),
          });
        }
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
            user_id: userId,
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
            user_id: userId,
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
        } else if (parsed.merchant && parsed.amount && receipt) {
          // Auto-create transaction + subscription
          const transactionDate = emailData.receivedAt
            ? new Date(emailData.receivedAt).toISOString().split("T")[0]
            : new Date().toISOString().split("T")[0];

          let subscriptionId: string | null = null;

          if (parsed.isSubscription) {
            const { data: existingSub } = await admin
              .from("subscriptions")
              .select("id")
              .eq("user_id", userId)
              .ilike("merchant", `%${parsed.merchant}%`)
              .eq("status", "active")
              .limit(1)
              .single();

            if (existingSub) {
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
              const { data: newSub } = await admin
                .from("subscriptions")
                .insert({
                  user_id: userId,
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
              user_id: userId,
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

          imported++;
        } else {
          imported++;
        }
      } catch {
        failed++;
      }

      // Write progress every 10 emails
      if ((i + 1) % 10 === 0 || i === messageIds.length - 1) {
        await updateProgress(userId, {
          phase: "processing",
          total,
          processed: i + 1,
          imported,
          skipped,
          failed,
          started_at: new Date().toISOString(),
        });
      }
    }
  } catch (err) {
    console.error("Gmail sync error:", err);
    await admin.from("users").update({
      gmail_sync_status: "failed",
      gmail_sync_progress: {
        phase: "done",
        imported,
        skipped,
        failed,
        error: "Failed to fetch emails from Gmail",
      } satisfies GmailSyncProgress,
    }).eq("id", userId);
    return;
  }

  // Mark complete
  await admin.from("users").update({
    gmail_sync_status: "completed",
    gmail_sync_progress: {
      phase: "done",
      total: imported + skipped + failed,
      processed: imported + skipped + failed,
      imported,
      skipped,
      failed,
      started_at: new Date().toISOString(),
    } satisfies GmailSyncProgress,
    gmail_last_synced_at: new Date().toISOString(),
  }).eq("id", userId);

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/transactions");
  revalidatePath("/dashboard/subscriptions");
  revalidatePath("/dashboard/analytics");
  revalidatePath("/dashboard/settings");
}
