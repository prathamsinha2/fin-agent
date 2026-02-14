import Link from "next/link";
import { ArrowRight, Plus, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatCurrency, formatDate } from "@/lib/format";
import { CATEGORY_LABELS } from "@/lib/constants";
import type { Transaction } from "@/types/database";

interface RecentTransactionsProps {
  transactions: Transaction[];
}

export function RecentTransactions({ transactions }: RecentTransactionsProps) {
  if (transactions.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <ShoppingBag className="w-10 h-10 text-muted-foreground/50 mb-3" />
        <p className="text-sm text-muted-foreground mb-3">No transactions yet</p>
        <Link href="/dashboard/transactions">
          <Button size="sm" variant="outline">
            <Plus className="w-4 h-4 mr-1" />
            Add First Transaction
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-1">
      {transactions.map((t) => (
        <div
          key={t.id}
          className="flex items-center gap-3 px-2 py-2.5 rounded-lg hover:bg-muted/30 transition-colors"
        >
          <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
            <ShoppingBag className="w-4 h-4 text-primary" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-foreground truncate">{t.merchant}</p>
            <p className="text-xs text-muted-foreground">
              {formatDate(t.transaction_date)}
              {t.category && ` \u00b7 ${CATEGORY_LABELS[t.category] ?? t.category}`}
            </p>
          </div>
          <span className="text-sm font-mono font-medium text-foreground shrink-0">
            {t.type === "refund" ? "+" : "-"}{formatCurrency(t.amount, t.currency)}
          </span>
        </div>
      ))}
      <Link
        href="/dashboard/transactions"
        className="flex items-center justify-center gap-1 pt-3 text-sm text-primary hover:text-primary/80 transition-colors"
      >
        View All <ArrowRight className="w-3.5 h-3.5" />
      </Link>
    </div>
  );
}
