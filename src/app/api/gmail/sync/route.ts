import { NextResponse, after } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createAdminClient } from "@/lib/supabase/server";
import { runGmailSync } from "@/lib/gmail-sync";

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

  // Prevent duplicate syncs
  if (user.gmail_sync_status === "running") {
    return NextResponse.json({ error: "Sync already in progress" }, { status: 409 });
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
    },
  }).eq("id", user.id);

  // Run sync in background after response is sent
  after(async () => {
    try {
      await runGmailSync(user.id);
    } catch (err) {
      console.error("Background sync failed:", err);
      await admin.from("users").update({
        gmail_sync_status: "failed",
        gmail_sync_progress: {
          phase: "done",
          error: "Unexpected sync failure",
        },
      }).eq("id", user.id);
    }
  });

  return NextResponse.json({ started: true });
}
