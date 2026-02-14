"use server";

import { auth, currentUser } from "@clerk/nextjs/server";
import { createServerClient, createAdminClient } from "@/lib/supabase/server";

export async function getUserId(): Promise<string> {
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("users")
    .select("id")
    .single();

  if (data) return data.id;

  // User not in DB yet (webhook may not have fired) — auto-provision
  const { userId } = await auth();
  if (!userId) throw new Error("Not authenticated");

  const user = await currentUser();
  const admin = createAdminClient();

  const { data: newUser, error: insertError } = await admin
    .from("users")
    .upsert(
      {
        clerk_id: userId,
        email: user?.emailAddresses[0]?.emailAddress ?? "",
        first_name: user?.firstName ?? null,
        last_name: user?.lastName ?? null,
        avatar_url: user?.imageUrl ?? null,
      },
      { onConflict: "clerk_id" }
    )
    .select("id")
    .single();

  if (insertError || !newUser) {
    throw new Error("Failed to create user record.");
  }

  return newUser.id;
}
