import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/server";
import { getAuthedClient, refreshAccessToken } from "@/lib/gmail";
import {
  extractEmailBody,
  isObviouslyNonFinancial,
  parseReceiptBatchAI,
  parseReceiptAI,
  parseReceiptRegex,
  getCerebrasRpmUsed,
  type EmailData,
  type ParsedReceipt,
  type AIParseResult,
} from "@/lib/receipt-parser";
import { SyncLogger } from "@/lib/sync-logger";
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

async function isCancelled(userId: string): Promise<boolean> {
  const admin = createAdminClient();
  const { data } = await admin
    .from("users")
    .select("gmail_sync_status")
    .eq("id", userId)
    .single();
  return data?.gmail_sync_status === "cancelled";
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
  } catch (err) {
    // Token refresh failed — try with existing token
    console.log("[Sync] Token refresh failed, using existing token:", err);
  }

  const gmail = getAuthedClient(accessToken, user.gmail_refresh_token);

  let imported = 0;
  let skipped = 0;
  let failed = 0;

  const logger = new SyncLogger();
  logger.clear();
  logger.ui("Token refreshed, starting sync...");

  try {
    logger.ui("Starting Gmail sync...");
    // Update phase to fetching
    await updateProgress(userId, {
      phase: "fetching",
      total: 0,
      processed: 0,
      imported: 0,
      skipped: 0,
      failed: 0,
      started_at: new Date().toISOString(),
      logs: logger.getLogs(),
    });

    // Search for receipts, subscriptions, and known services
    const queries = [
      "subject:(receipt OR invoice OR \"payment confirmation\" OR \"order confirmation\" OR subscription OR renewal OR billing OR charged) -subject:(OTP OR verify OR verification OR \"reset password\" OR shipped OR \"out for delivery\") newer_than:180d",
      "from:(netflix OR hotstar OR amazon OR playstation OR spotify OR youtube OR google OR apple OR disney OR jio OR airtel OR swiggy OR zomato OR flipkart OR myntra OR paytm OR phonepe OR gpay OR razorpay OR linkedin OR cred OR bhim OR amazonpay OR zepto OR blinkit OR bigbasket OR dunzo OR jiomart) newer_than:180d",
      "{category:updates category:promotions} subject:(receipt OR invoice OR payment OR subscription OR renewal OR billing) newer_than:180d",
      "from:(hdfcbank OR icicibank OR sbi OR axisbank OR kotak OR yesbank OR pnb OR bobfinancial OR indusind OR idfc OR rbl OR federalbank OR iob OR canarabank OR unionbankofindia OR bandhanbank) subject:(debited OR debit OR transaction OR txn OR payment OR spent OR charged OR withdrawn OR successful OR completed OR credited OR \"txn alert\" OR \"transaction alert\") newer_than:180d",
      "subject:(\"credit card\" OR \"card payment\" OR \"card bill\" OR \"card due\" OR \"payment due\" OR \"statement ready\" OR \"card transaction\" OR \"cc payment\" OR \"credit card payment\") newer_than:180d",
      "subject:(UPI OR \"money sent\" OR \"money received\" OR \"UPI payment\" OR \"paid to\" OR \"received from\" OR \"payment successful\" OR \"transaction successful\" OR \"amount debited\" OR \"payment completed\") newer_than:180d",
    ];

    const allMessageIds: { id: string }[] = [];
    const MAX_PER_QUERY = 500;
    for (let qi = 0; qi < queries.length; qi++) {
      const q = queries[qi];
      try {
        let pageToken: string | undefined;
        let totalInQuery = 0;
        let newInQuery = 0;

        do {
          const listRes = await gmail.users.messages.list({
            userId: "me",
            q,
            maxResults: 100,
            pageToken,
          });
          const msgs = listRes.data.messages ?? [];
          for (const msg of msgs) {
            if (msg.id && !allMessageIds.some((m) => m.id === msg.id)) {
              allMessageIds.push({ id: msg.id });
              newInQuery++;
            }
          }
          totalInQuery += msgs.length;
          pageToken = listRes.data.nextPageToken ?? undefined;
        } while (pageToken && totalInQuery < MAX_PER_QUERY);

        logger.ui(`Query ${qi + 1}/${queries.length}: ${totalInQuery} results (${Math.ceil(totalInQuery / 100)} pages), ${newInQuery} new unique`);
      } catch (err) {
        logger.ui(`Query ${qi + 1}/${queries.length} FAILED: ${err instanceof Error ? err.message : err}`);
      }
    }

    const messageIds = allMessageIds;
    logger.ui(`Found ${messageIds.length} emails to process`);

    if (messageIds.length === 0) {
      logger.ui("No emails found, sync complete");
      await admin.from("users").update({
        gmail_sync_status: "completed",
        gmail_sync_progress: {
          phase: "done",
          total: 0, processed: 0, imported: 0, skipped: 0, failed: 0,
          started_at: new Date().toISOString(),
          logs: logger.getLogs(),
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

    // Filter out already-processed message IDs
    const newMessageIds = messageIds.filter((m) => !existingIds.has(m.id));
    const alreadySkipped = messageIds.length - newMessageIds.length;
    skipped += alreadySkipped;

    const total = newMessageIds.length;
    let processed = 0;
    logger.ui(`${alreadySkipped} already in DB, ${total} new to process`);

    await updateProgress(userId, {
      phase: "processing",
      total,
      processed: 0,
      imported: 0,
      skipped: 0,
      failed: 0,
      started_at: new Date().toISOString(),
      logs: logger.getLogs(),
    });

    // Helper: store an AI result into DB
    const retryQueue: { msgId: string; email: EmailData }[] = [];

    async function processAIResult(
      result: AIParseResult,
      item: { msgId: string; email: EmailData },
      regexFallback: boolean,
    ) {
      const { msgId, email: emailData } = item;
      const subj = emailData.subject.slice(0, 60);

      if (result.status === "rate_limited" && !regexFallback) {
        logger.ui(`  [rate-limited] Queued for retry: "${subj}"`);
        retryQueue.push(item);
        return;
      }

      if (result.status === "success" && !result.isFinancial) {
        logger.ui(`  [non-financial] Skipped: "${subj}"`);
        const { error: skipErr } = await admin.from("email_receipts").insert({
          user_id: userId,
          gmail_message_id: msgId,
          from_address: emailData.from,
          subject: emailData.subject,
          received_at: emailData.receivedAt
            ? new Date(emailData.receivedAt).toISOString()
            : new Date().toISOString(),
          merchant: null,
          amount: null,
          currency: "INR",
          parsed_data: result.receipt as unknown as Record<string, unknown>,
          processing_status: "skipped",
        });
        if (skipErr) logger.ui(`  [db-error] Skip insert failed for "${subj}": ${skipErr.message}`);
        skipped++;
        return;
      }

      let parsed: ParsedReceipt;
      if (result.status === "success") {
        const regexResult = parseReceiptRegex(emailData);
        parsed = {
          merchant: result.receipt.merchant ?? regexResult.merchant,
          amount: result.receipt.amount ?? regexResult.amount,
          currency: result.receipt.currency ?? regexResult.currency,
          isSubscription: result.receipt.isSubscription,
          billingCycle: result.receipt.isSubscription ? (result.receipt.billingCycle ?? regexResult.billingCycle) : null,
          category: result.receipt.category ?? regexResult.category,
          paymentMode: result.receipt.paymentMode ?? regexResult.paymentMode,
          paymentSource: result.receipt.paymentSource ?? regexResult.paymentSource,
        };
        logger.ui(`  [ai-ok] "${subj}" → ${parsed.merchant ?? "?"} ${parsed.amount ?? "?"} ${parsed.currency} [${parsed.category ?? "no-cat"}]`);
      } else {
        parsed = parseReceiptRegex(emailData);
        logger.ui(`  [regex-fallback] AI ${result.status}, regex: "${subj}" → ${parsed.merchant ?? "?"} ${parsed.amount ?? "?"} ${parsed.currency}`);
      }

      const { data: receipt, error: receiptError } = await admin
        .from("email_receipts")
        .insert({
          user_id: userId,
          gmail_message_id: msgId,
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
        logger.ui(`  [db-error] Receipt insert failed for "${subj}": ${receiptError.message}`);
        failed++;
        return;
      }

      if (!parsed.merchant || !parsed.amount) {
        logger.ui(`  [incomplete] No merchant/amount for "${subj}", saved as failed receipt`);
        imported++;
        return;
      }

      if (parsed.merchant && parsed.amount && receipt) {
        const transactionDate = emailData.receivedAt
          ? new Date(emailData.receivedAt).toISOString().split("T")[0]
          : new Date().toISOString().split("T")[0];

        let subscriptionId: string | null = null;

        if (parsed.isSubscription) {
          const { data: existingSub, error: subFindErr } = await admin
            .from("subscriptions")
            .select("id")
            .eq("user_id", userId)
            .ilike("merchant", `%${parsed.merchant}%`)
            .eq("status", "active")
            .limit(1)
            .single();

          if (subFindErr && subFindErr.code !== "PGRST116") {
            logger.ui(`  [db-error] Subscription lookup failed: ${subFindErr.message}`);
          }

          if (existingSub) {
            logger.ui(`  [subscription] Updated existing: ${parsed.merchant} (${existingSub.id})`);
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
            const { data: newSub, error: subCreateErr } = await admin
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

            if (subCreateErr) {
              logger.ui(`  [db-error] Subscription create failed for ${parsed.merchant}: ${subCreateErr.message}`);
            } else if (newSub) {
              logger.ui(`  [subscription] Created new: ${parsed.merchant} (${newSub.id})`);
              subscriptionId = newSub.id;
            }
          }
        }

        const { data: txn, error: txnError } = await admin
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
            payment_mode: parsed.paymentMode || null,
            payment_source: parsed.paymentSource || null,
          })
          .select("id")
          .single();

        if (txnError) {
          logger.ui(`  [db-error] Transaction insert failed for ${parsed.merchant}: ${txnError.message}`);
        } else {
          logger.ui(`  [imported] ${parsed.merchant} ${parsed.amount} ${parsed.currency} (${parsed.category ?? "no-cat"}, ${parsed.paymentMode ?? "no-mode"})`);
        }

        if (txn) {
          await admin
            .from("email_receipts")
            .update({ transaction_id: txn.id })
            .eq("id", receipt.id);
        }
      }

      imported++;
    }

    // === Interleaved fetch + process: batch 15 message IDs at a time ===
    const BATCH_SIZE = 15;
    const totalBatches = Math.ceil(newMessageIds.length / BATCH_SIZE);
    let consecutiveRateLimits = 0;
    const MAX_CONSECUTIVE_RATE_LIMITS = 3;

    for (let i = 0; i < newMessageIds.length; i += BATCH_SIZE) {
      const batchNum = Math.floor(i / BATCH_SIZE) + 1;
      const batchMsgIds = newMessageIds.slice(i, i + BATCH_SIZE);

      // Step 1: Fetch emails from Gmail API
      const batchItems: { msgId: string; email: EmailData }[] = [];
      for (const msg of batchMsgIds) {
        try {
          const detail = await gmail.users.messages.get({
            userId: "me",
            id: msg.id,
            format: "full",
          });

          const headers = detail.data.payload?.headers ?? [];
          const getHeader = (name: string) =>
            headers.find((h) => h.name?.toLowerCase() === name.toLowerCase())?.value ?? "";

          const emailData: EmailData = {
            subject: getHeader("Subject"),
            from: getHeader("From"),
            snippet: detail.data.snippet ?? "",
            body: extractEmailBody(detail.data.payload),
            receivedAt: getHeader("Date"),
          };

          // Pre-filter non-financial emails (skip Gemini)
          if (isObviouslyNonFinancial(emailData)) {
            logger.ui(`Pre-filtered: "${emailData.subject.slice(0, 60)}"`);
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
              parsed_data: {} as Record<string, unknown>,
              processing_status: "skipped",
            });
            skipped++;
            processed++;
          } else {
            batchItems.push({ msgId: msg.id, email: emailData });
          }
        } catch (err) {
          logger.ui(`  [gmail-error] Failed to fetch email ${msg.id}: ${err instanceof Error ? err.message : err}`);
          failed++;
          processed++;
        }
      }

      logger.ui(`Batch ${batchNum}/${totalBatches}: fetched ${batchMsgIds.length} emails, ${batchItems.length} for AI parse`);

      // Step 2: Send batch to Cerebras (if any non-filtered emails remain)
      if (batchItems.length > 0) {
        const emails = batchItems.map((c) => c.email);
        logger.ui(`Batch ${batchNum}/${totalBatches}: ${batchItems.length} emails → Cerebras [RPM: ${getCerebrasRpmUsed()}/25]`);
        const results = await parseReceiptBatchAI(emails, logger);

        // Step 3: Process each result
        const allRateLimited = results.every((r) => r.status === "rate_limited");
        for (let j = 0; j < batchItems.length; j++) {
          try {
            await processAIResult(results[j], batchItems[j], false);
          } catch (err) {
            logger.ui(`  [process-error] "${batchItems[j].email.subject.slice(0, 60)}": ${err instanceof Error ? err.message : err}`);
            failed++;
          }
          // Only count as processed if not deferred to retry queue
          if (results[j].status !== "rate_limited") {
            processed++;
          }
        }

        // Circuit breaker: abort if API is consistently rate limiting
        if (allRateLimited) {
          consecutiveRateLimits++;
          logger.ui(`Rate limited ${consecutiveRateLimits}/${MAX_CONSECUTIVE_RATE_LIMITS} consecutive batches`);
          if (consecutiveRateLimits >= MAX_CONSECUTIVE_RATE_LIMITS) {
            logger.ui("Aborting AI: Cerebras API is consistently rate limiting. Falling back to regex for remaining emails.");
            // Fall back to regex for all remaining + retry queue items
            logger.ui(`Processing ${retryQueue.length} queued items with regex fallback...`);
            for (const item of retryQueue) {
              try {
                await processAIResult({ status: "error" }, item, true);
                processed++;
              } catch (err) {
                logger.ui(`  [fallback-error] "${item.email.subject.slice(0, 60)}": ${err instanceof Error ? err.message : err}`);
                failed++;
                processed++;
              }
            }
            retryQueue.length = 0;
            // Process remaining unprocessed batches with regex only
            const remainingCount = newMessageIds.length - (i + BATCH_SIZE);
            logger.ui(`Processing ${Math.max(0, remainingCount)} remaining emails with regex only...`);
            for (let k = i + BATCH_SIZE; k < newMessageIds.length; k += BATCH_SIZE) {
              const remainingMsgIds = newMessageIds.slice(k, k + BATCH_SIZE);
              const fallbackBatchNum = Math.floor(k / BATCH_SIZE) + 1;
              logger.ui(`Regex-only batch ${fallbackBatchNum}/${totalBatches}: ${remainingMsgIds.length} emails`);
              for (const msg of remainingMsgIds) {
                try {
                  const detail = await gmail.users.messages.get({ userId: "me", id: msg.id, format: "full" });
                  const headers = detail.data.payload?.headers ?? [];
                  const getHeader = (name: string) =>
                    headers.find((h) => h.name?.toLowerCase() === name.toLowerCase())?.value ?? "";
                  const emailData: EmailData = {
                    subject: getHeader("Subject"),
                    from: getHeader("From"),
                    snippet: detail.data.snippet ?? "",
                    body: extractEmailBody(detail.data.payload),
                    receivedAt: getHeader("Date"),
                  };
                  if (isObviouslyNonFinancial(emailData)) {
                    logger.ui(`  [pre-filtered] "${emailData.subject.slice(0, 60)}"`);
                    await admin.from("email_receipts").insert({
                      user_id: userId, gmail_message_id: msg.id, from_address: emailData.from,
                      subject: emailData.subject, received_at: emailData.receivedAt ? new Date(emailData.receivedAt).toISOString() : new Date().toISOString(),
                      merchant: null, amount: null, currency: "INR", parsed_data: {} as Record<string, unknown>, processing_status: "skipped",
                    });
                    skipped++;
                  } else {
                    await processAIResult({ status: "error" }, { msgId: msg.id, email: emailData }, true);
                  }
                  processed++;
                } catch (err) {
                  logger.ui(`  [fallback-error] email ${msg.id}: ${err instanceof Error ? err.message : err}`);
                  failed++;
                  processed++;
                }
              }
              await updateProgress(userId, {
                phase: "processing", total, processed, imported, skipped, failed,
                started_at: new Date().toISOString(), logs: logger.getLogs(),
              });
            }
            logger.ui(`Circuit breaker done. ${imported} imported, ${skipped} skipped, ${failed} failed`);
            break;
          }
        } else {
          consecutiveRateLimits = 0;
        }
      }

      // Step 4: Update progress after each batch
      await updateProgress(userId, {
        phase: "processing",
        total,
        processed,
        imported,
        skipped,
        failed,
        started_at: new Date().toISOString(),
        logs: logger.getLogs(),
      });

      logger.ui(`Progress: ${processed}/${total} — ${imported} imported, ${skipped} skipped, ${failed} failed`);

      // Check cancellation
      if (await isCancelled(userId)) {
        logger.ui("Sync cancelled by user");
        await admin.from("users").update({
          gmail_sync_status: "cancelled",
          gmail_sync_progress: {
            phase: "done",
            total, processed, imported, skipped, failed,
            started_at: new Date().toISOString(),
            logs: logger.getLogs(),
          } satisfies GmailSyncProgress,
        }).eq("id", userId);
        return;
      }
    }

    // === Retry queue for rate-limited emails ===
    if (retryQueue.length > 0 && !(await isCancelled(userId))) {
      logger.ui(`Retrying ${retryQueue.length} rate-limited emails after 30s cooldown...`);
      await updateProgress(userId, {
        phase: "processing",
        total: total + retryQueue.length,
        processed, imported, skipped, failed,
        started_at: new Date().toISOString(),
        logs: logger.getLogs(),
      });
      await new Promise((r) => setTimeout(r, 30_000));

      for (const item of retryQueue) {
        if (await isCancelled(userId)) {
          logger.ui("Sync cancelled by user during retry");
          await admin.from("users").update({
            gmail_sync_status: "cancelled",
            gmail_sync_progress: {
              phase: "done",
              total: total + retryQueue.length, processed, imported, skipped, failed,
              started_at: new Date().toISOString(),
              logs: logger.getLogs(),
            } satisfies GmailSyncProgress,
          }).eq("id", userId);
          return;
        }

        logger.ui(`Retrying (${retryQueue.indexOf(item) + 1}/${retryQueue.length}): "${item.email.subject.slice(0, 60)}"`);
        try {
          const result = await parseReceiptAI(item.email, logger);
          logger.ui(`  Retry result: ${result.status}`);
          await processAIResult(result, item, true);
        } catch (err) {
          logger.ui(`  [retry-error] "${item.email.subject.slice(0, 60)}": ${err instanceof Error ? err.message : err}`);
          failed++;
        }

        processed++;
        await updateProgress(userId, {
          phase: "processing",
          total: total + retryQueue.length,
          processed,
          imported,
          skipped,
          failed,
          started_at: new Date().toISOString(),
          logs: logger.getLogs(),
        });
      }
    }
  } catch (err) {
    logger.ui(`Sync error: ${err}`);
    await admin.from("users").update({
      gmail_sync_status: "failed",
      gmail_sync_progress: {
        phase: "done",
        imported,
        skipped,
        failed,
        error: "Failed to fetch emails from Gmail",
        logs: logger.getLogs(),
      } satisfies GmailSyncProgress,
    }).eq("id", userId);
    return;
  }

  // Mark complete
  logger.ui(`Sync complete: ${imported} imported, ${skipped} skipped, ${failed} failed`);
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
      logs: logger.getLogs(),
    } satisfies GmailSyncProgress,
    gmail_last_synced_at: new Date().toISOString(),
  }).eq("id", userId);

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/transactions");
  revalidatePath("/dashboard/subscriptions");
  revalidatePath("/dashboard/analytics");
  revalidatePath("/dashboard/settings");
}
