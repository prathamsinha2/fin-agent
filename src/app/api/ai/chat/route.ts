import { auth } from "@clerk/nextjs/server";
import { createAdminClient } from "@/lib/supabase/server";
import { runAgent } from "@/lib/ai-agent";
import type { HistoryMessage } from "@/types/ai";

export const maxDuration = 60;

export async function POST(req: Request) {
  try {
    const { userId: clerkId } = await auth();
    if (!clerkId) {
      return new Response("Unauthorized", { status: 401 });
    }

    const body = await req.json();
    const message = body.message as string;
    const history = (body.history ?? []) as HistoryMessage[];

    if (!message || typeof message !== "string") {
      return new Response("Missing message", { status: 400 });
    }

    // Get internal user ID from clerk_id
    const supabase = createAdminClient();
    const { data: user, error: userError } = await supabase
      .from("users")
      .select("id")
      .eq("clerk_id", clerkId)
      .single();

    if (userError || !user) {
      return new Response("User not found", { status: 404 });
    }

    // Fetch user preferences for financial context
    const { data: prefs } = await supabase
      .from("user_preferences")
      .select("monthly_budget, category_budgets, currency")
      .eq("user_id", user.id)
      .single();

    const financialContext = {
      monthlyBudget: prefs?.monthly_budget ?? null,
      categoryBudgets: prefs?.category_budgets ?? {},
      currency: prefs?.currency ?? "INR",
    };

    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        try {
          for await (const event of runAgent(user.id, message, history, financialContext)) {
            const data = JSON.stringify(event);
            controller.enqueue(encoder.encode(`data: ${data}\n\n`));
          }
          controller.enqueue(encoder.encode("data: [DONE]\n\n"));
        } catch (err) {
          const errorEvent = JSON.stringify({
            type: "text",
            content: "Sorry, I encountered an error processing your request. Please try again.",
          });
          controller.enqueue(encoder.encode(`data: ${errorEvent}\n\n`));
          controller.enqueue(encoder.encode("data: [DONE]\n\n"));
          console.error("AI agent error:", err);
        } finally {
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    });
  } catch (err) {
    console.error("AI chat route error:", err);
    return new Response("Internal server error", { status: 500 });
  }
}
