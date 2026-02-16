import { NextResponse, after } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createAdminClient } from "@/lib/supabase/server";
import { runGmailSync } from "@/lib/gmail-sync";
import type { GmailSyncProgress } from "@/types/database";

export const maxDuration = 300; // 5 minutes max for background sync

export async function POST() {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const admin = createAdminClient();

  // Get the Supabase user ID
  const { data: user } = await admin
    .from("users")
    .select("id, gmail_sync_status, gmail_access_token")
    .eq("clerk_id", userId)
    .single();

  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  if (!user.gmail_access_token) {
    return NextResponse.json({ error: "Gmail not connected" }, { status: 400 });
  }

  // Prevent duplicate syncs — but allow restart if stuck for > 5 minutes
  if (user.gmail_sync_status === "running") {
    const { data: progressData } = await admin
      .from("users")
      .select("gmail_sync_progress")
      .eq("id", user.id)
      .single();
    const startedAt = (progressData?.gmail_sync_progress as GmailSyncProgress)?.started_at;
    const staleMinutes = startedAt ? (Date.now() - new Date(startedAt).getTime()) / 60_000 : Infinity;
    if (staleMinutes < 5) {
      return NextResponse.json({ error: "Sync already in progress" }, { status: 409 });
    }
    // Stale sync — allow restart
  }

  // Set status to running with initial progress
  await admin.from("users").update({
    gmail_sync_status: "running",
    gmail_sync_progress: {
      phase: "fetching",
      total: 0,
      processed: 0,
      imported: 0,
      skipped: 0,
      failed: 0,
      started_at: new Date().toISOString(),
      logs: ["[Starting] Sync initiated..."],
    },
  }).eq("id", user.id);

  // Use Next.js after() to run sync in the background.
  // This returns the response immediately but keeps the serverless
  // function alive (respects maxDuration) so the sync completes.
  after(async () => {
    try {
      await runGmailSync(user.id);
    } catch (err) {
      console.error("Background sync failed:", err);
      await admin.from("users").update({
        gmail_sync_status: "failed",
        gmail_sync_progress: {
          phase: "done",
          error: `Sync crashed: ${err instanceof Error ? err.message : String(err)}`,
          logs: [`[ERROR] Sync crashed: ${err instanceof Error ? err.message : String(err)}`],
        },
      }).eq("id", user.id);
    }
  });

  return NextResponse.json({ started: true });
}
