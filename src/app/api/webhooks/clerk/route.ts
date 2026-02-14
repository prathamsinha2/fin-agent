import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { Webhook } from "svix";
import { createAdminClient } from "@/lib/supabase/server";

type ClerkWebhookEvent = {
  type: string;
  data: {
    id: string;
    email_addresses?: { email_address: string }[];
    first_name?: string | null;
    last_name?: string | null;
    image_url?: string | null;
  };
};

export async function POST(req: Request) {
  const webhookSecret = process.env.CLERK_WEBHOOK_SECRET;

  if (!webhookSecret) {
    console.warn(
      "CLERK_WEBHOOK_SECRET not set — skipping webhook verification. Set it in .env.local for production."
    );
    return NextResponse.json(
      { error: "Webhook secret not configured" },
      { status: 500 }
    );
  }

  const headerPayload = await headers();
  const svixId = headerPayload.get("svix-id");
  const svixTimestamp = headerPayload.get("svix-timestamp");
  const svixSignature = headerPayload.get("svix-signature");

  if (!svixId || !svixTimestamp || !svixSignature) {
    return NextResponse.json(
      { error: "Missing svix headers" },
      { status: 400 }
    );
  }

  const payload = await req.json();
  const body = JSON.stringify(payload);

  let event: ClerkWebhookEvent;
  try {
    const wh = new Webhook(webhookSecret);
    event = wh.verify(body, {
      "svix-id": svixId,
      "svix-timestamp": svixTimestamp,
      "svix-signature": svixSignature,
    }) as ClerkWebhookEvent;
  } catch (err) {
    console.error("Webhook verification failed:", err);
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  const supabase = createAdminClient();
  const { type, data } = event;

  try {
    switch (type) {
      case "user.created": {
        const email = data.email_addresses?.[0]?.email_address ?? "";
        await supabase.from("users").insert({
          clerk_id: data.id,
          email,
          first_name: data.first_name ?? null,
          last_name: data.last_name ?? null,
          avatar_url: data.image_url ?? null,
        });
        break;
      }

      case "user.updated": {
        const email = data.email_addresses?.[0]?.email_address ?? "";
        await supabase
          .from("users")
          .update({
            email,
            first_name: data.first_name ?? null,
            last_name: data.last_name ?? null,
            avatar_url: data.image_url ?? null,
            updated_at: new Date().toISOString(),
          })
          .eq("clerk_id", data.id);
        break;
      }

      case "user.deleted": {
        await supabase.from("users").delete().eq("clerk_id", data.id);
        break;
      }
    }
  } catch (err) {
    console.error(`Error handling ${type}:`, err);
    return NextResponse.json(
      { error: "Database operation failed" },
      { status: 500 }
    );
  }

  return NextResponse.json({ success: true });
}
