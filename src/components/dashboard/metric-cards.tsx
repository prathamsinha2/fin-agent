import Link from "next/link";
import { DollarSign, Receipt, TrendingUp, TrendingDown, ArrowRight } from "lucide-react";
import { formatCurrency } from "@/lib/format";

interface MetricCardsProps {
  totalSpending: number;
  transactionCount: number;
  avgTransaction: number;
  monthOverMonthChange: number;
  currency?: string;
}

export function MetricCards({
  totalSpending,
  transactionCount,
  avgTransaction,
  monthOverMonthChange,
  currency = "USD",
}: MetricCardsProps) {
  const changePositive = monthOverMonthChange > 0;
  const changeLabel = changePositive
    ? `+${monthOverMonthChange.toFixed(1)}%`
    : monthOverMonthChange === 0
      ? "0%"
      : `${monthOverMonthChange.toFixed(1)}%`;

  const metrics = [
    {
      title: "Total Spending",
      value: formatCurrency(totalSpending, currency),
      subtitle: "this month",
      icon: DollarSign,
      href: "/dashboard/transactions",
      color: "text-blue-400",
      bgColor: "bg-blue-500/10",
    },
    {
      title: "Transactions",
      value: String(transactionCount),
      subtitle: "this month",
      icon: Receipt,
      href: "/dashboard/transactions",
      color: "text-emerald",
      bgColor: "bg-emerald/10",
    },
    {
      title: "Avg Transaction",
      value: formatCurrency(avgTransaction, currency),
      icon: ArrowRight,
      href: "/dashboard/transactions",
      color: "text-purple",
      bgColor: "bg-purple/10",
    },
    {
      title: "vs Last Month",
      value: changeLabel,
      subtitle: changePositive ? "more than last month" : monthOverMonthChange < 0 ? "less than last month" : "same as last month",
      icon: changePositive ? TrendingUp : TrendingDown,
      href: "/dashboard/analytics",
      color: changePositive ? "text-red-400" : "text-emerald",
      bgColor: changePositive ? "bg-red-500/10" : "bg-emerald/10",
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {metrics.map((m) => (
        <Link key={m.title} href={m.href} className="glass-card-hover p-5 group">
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm text-muted-foreground">{m.title}</p>
            <div className={`w-9 h-9 rounded-lg ${m.bgColor} flex items-center justify-center`}>
              <m.icon className={`w-4 h-4 ${m.color}`} />
            </div>
          </div>
          <p className="text-2xl font-bold font-mono text-foreground">{m.value}</p>
          {m.subtitle && (
            <p className="text-xs text-muted-foreground mt-1">{m.subtitle}</p>
          )}
        </Link>
      ))}
    </div>
  );
}
