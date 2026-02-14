import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { getTokensFromCode } from "@/lib/gmail";
import { createAdminClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.redirect(new URL("/sign-in", request.url));
  }

  const code = request.nextUrl.searchParams.get("code");
  if (!code) {
    return NextResponse.redirect(
      new URL("/dashboard/settings?gmail=error&reason=no_code", request.url)
    );
  }

  try {
    const tokens = await getTokensFromCode(code);

    const admin = createAdminClient();
    const { error } = await admin
      .from("users")
      .update({
        gmail_access_token: tokens.access_token,
        gmail_refresh_token: tokens.refresh_token,
        gmail_connected_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("clerk_id", userId);

    if (error) {
      console.error("Failed to store Gmail tokens:", error);
      return NextResponse.redirect(
        new URL("/dashboard/settings?gmail=error&reason=db_error", request.url)
      );
    }

    return NextResponse.redirect(
      new URL("/dashboard/settings?gmail=connected", request.url)
    );
  } catch (err) {
    console.error("Gmail OAuth callback error:", err);
    return NextResponse.redirect(
      new URL("/dashboard/settings?gmail=error&reason=token_exchange", request.url)
    );
  }
}
