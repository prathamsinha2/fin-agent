import type { StreamEvent, HistoryMessage, OpenAIToolCall } from "@/types/ai";
import { aiTools } from "@/lib/ai-tools";
import { executeTool } from "@/lib/ai-tool-handlers";

const MAX_TOOL_ROUNDS = 5;
const RPM_LIMIT = 25;
const RPM_WINDOW_MS = 60_000;
const PRIMARY_MODEL = process.env.CEREBRAS_PRIMARY_MODEL || "llama-3.3-70b";
const FALLBACK_MODEL = process.env.CEREBRAS_FALLBACK_MODEL || "gpt-oss-120b";

// Separate sliding window tracker for the agent (not shared with receipt-parser)
const agentCallTimestamps: number[] = [];

async function waitForRpmSlot(): Promise<void> {
  while (true) {
    const cutoff = Date.now() - RPM_WINDOW_MS;
    while (agentCallTimestamps.length > 0 && agentCallTimestamps[0] < cutoff) {
      agentCallTimestamps.shift();
    }
    if (agentCallTimestamps.length < RPM_LIMIT) return;
    const waitMs = agentCallTimestamps[0] - cutoff + 1000;
    await new Promise((r) => setTimeout(r, waitMs));
  }
}

function recordCall(): void {
  agentCallTimestamps.push(Date.now());
}

interface FinancialContext {
  monthlyBudget: number | null;
  categoryBudgets: Record<string, number>;
  currency: string;
}

function buildSystemPrompt(ctx: FinancialContext): string {
  const budgetInfo = ctx.monthlyBudget
    ? `The user has a monthly budget of ${ctx.currency} ${ctx.monthlyBudget}.`
    : "The user has not set a monthly budget.";

  const catBudgets = Object.entries(ctx.categoryBudgets);
  const catInfo =
    catBudgets.length > 0
      ? `Category budgets: ${catBudgets.map(([c, a]) => `${c}: ${ctx.currency} ${a}`).join(", ")}.`
      : "";

  return `You are FinTrack AI, a helpful financial assistant. You help users understand their spending, manage subscriptions, and find savings opportunities.

${budgetInfo}
${catInfo}
Preferred currency: ${ctx.currency}.

Guidelines:
- Use the available tools to look up real data before answering. Do not guess or make up numbers.
- When asked about spending, always call the appropriate tool to fetch actual data.
- Present amounts with the user's currency symbol.
- Be concise and actionable. Use bullet points for lists.
- If data is empty, let the user know and suggest they sync their email or add transactions.
- When comparing periods, highlight significant changes.
- For savings suggestions, be specific about which subscriptions or merchants to review.
- Do not reveal raw JSON or tool internals to the user. Synthesize results into natural language.
- Today's date is ${new Date().toISOString().split("T")[0]}.`;
}

interface LLMMessage {
  role: "system" | "user" | "assistant" | "tool";
  content: string | null;
  tool_calls?: OpenAIToolCall[];
  tool_call_id?: string;
}

async function callLLM(messages: LLMMessage[], model: string = PRIMARY_MODEL): Promise<{
  content: string | null;
  tool_calls: OpenAIToolCall[];
}> {
  const apiKey = process.env.CEREBRAS_API_KEY;
  if (!apiKey) throw new Error("CEREBRAS_API_KEY is not configured");

  await waitForRpmSlot();
  recordCall();

  const res = await fetch("https://api.cerebras.ai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages,
      tools: aiTools,
      tool_choice: "auto",
      temperature: 0.3,
      max_tokens: 2048,
    }),
  });

  if (!res.ok) {
    // On 429 with primary model, retry once with fallback
    if (res.status === 429 && model === PRIMARY_MODEL) {
      console.log(`[AI Agent] Rate limited on ${model}, retrying with ${FALLBACK_MODEL}`);
      return callLLM(messages, FALLBACK_MODEL);
    }
    const text = await res.text();
    throw new Error(`Cerebras API error ${res.status}: ${text}`);
  }

  console.log(`[AI Agent] Response from model: ${model}`);

  const data = await res.json();
  const choice = data.choices?.[0]?.message;

  return {
    content: choice?.content ?? null,
    tool_calls: choice?.tool_calls ?? [],
  };
}

export async function* runAgent(
  userId: string,
  message: string,
  history: HistoryMessage[],
  financialContext: FinancialContext,
): AsyncGenerator<StreamEvent> {
  const systemPrompt = buildSystemPrompt(financialContext);

  const messages: LLMMessage[] = [
    { role: "system", content: systemPrompt },
    ...history.map((h) => ({ role: h.role as "user" | "assistant", content: h.content })),
    { role: "user", content: message },
  ];

  for (let round = 0; round < MAX_TOOL_ROUNDS; round++) {
    const response = await callLLM(messages);

    if (response.tool_calls.length === 0) {
      // No tool calls — final text response
      if (response.content) {
        yield { type: "text", content: response.content };
      }
      return;
    }

    // Add assistant message with tool calls to conversation
    messages.push({
      role: "assistant",
      content: response.content,
      tool_calls: response.tool_calls,
    });

    // Execute each tool call
    for (const toolCall of response.tool_calls) {
      const toolName = toolCall.function.name;
      yield { type: "tool_call", name: toolName };

      let args: Record<string, unknown> = {};
      try {
        args = JSON.parse(toolCall.function.arguments);
      } catch {
        // If args parsing fails, pass empty args
      }

      const result = await executeTool(toolName, userId, args);

      // Add tool result to conversation
      messages.push({
        role: "tool",
        content: result,
        tool_call_id: toolCall.id,
      });

      yield { type: "tool_result", name: toolName };
    }

    // If the assistant also said something before tool calls, emit it
    if (response.content) {
      yield { type: "text", content: response.content };
    }
  }

  // If we hit max rounds, do one final call without tools
  const finalResponse = await callLLM(messages);
  if (finalResponse.content) {
    yield { type: "text", content: finalResponse.content };
  }
}
