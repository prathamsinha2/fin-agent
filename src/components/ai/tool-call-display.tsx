import { Loader2, CheckCircle2, Database, CreditCard, TrendingUp, Search, PiggyBank, BarChart3, Calendar } from "lucide-react";
import type { ToolCallStatus } from "@/types/ai";

const toolMeta: Record<string, { label: string; icon: React.ElementType }> = {
  get_transactions: { label: "Fetching transactions", icon: Database },
  get_subscriptions: { label: "Loading subscriptions", icon: CreditCard },
  get_spending_summary: { label: "Calculating spending", icon: BarChart3 },
  compare_periods: { label: "Comparing periods", icon: TrendingUp },
  find_savings: { label: "Finding savings", icon: PiggyBank },
  categorize_spending: { label: "Analyzing category", icon: Search },
  predict_upcoming: { label: "Predicting charges", icon: Calendar },
};

export function ToolCallDisplay({ toolCalls }: { toolCalls: ToolCallStatus[] }) {
  if (toolCalls.length === 0) return null;

  return (
    <div className="flex flex-col gap-1.5 mb-2">
      {toolCalls.map((tc, i) => {
        const meta = toolMeta[tc.name] ?? { label: tc.name, icon: Database };
        const Icon = meta.icon;

        return (
          <div
            key={`${tc.name}-${i}`}
            className="flex items-center gap-2 text-xs text-muted-foreground"
          >
            <Icon className="w-3.5 h-3.5" />
            <span>{meta.label}</span>
            {tc.status === "running" ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />
            ) : (
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
            )}
          </div>
        );
      })}
    </div>
  );
}
