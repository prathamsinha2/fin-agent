import { BarChart3 } from "lucide-react";
import {
  getDashboardMetrics,
  getRecentTransactions,
  getSpendingByMonth,
  getSpendingByCategory,
  getMonthlyComparison,
} from "@/actions/dashboard";
import { getPreferences } from "@/actions/preferences";
import { getCurrencySymbol } from "@/lib/format";
import { MetricCards } from "@/components/dashboard/metric-cards";
import { SpendingChart } from "@/components/dashboard/spending-chart";
import { RecentTransactions } from "@/components/dashboard/recent-transactions";
import { CategoryBreakdown } from "@/components/analytics/category-breakdown";
import { MonthlyComparison } from "@/components/analytics/monthly-comparison";

export default async function AnalyticsPage() {
  const [metrics, recentTransactions, spendingData, categoryData, comparisonData, preferences] =
    await Promise.all([
      getDashboardMetrics(),
      getRecentTransactions(5),
      getSpendingByMonth(6),
      getSpendingByCategory(),
      getMonthlyComparison(6),
      getPreferences(),
    ]);

  const currency = preferences.currency;
  const currencySymbol = getCurrencySymbol(currency);

  return (
    <div className="p-6 lg:p-8 space-y-6">
      <div className="flex items-center gap-3">
        <BarChart3 className="w-6 h-6 text-primary" />
        <h1 className="text-2xl font-bold text-foreground">Analytics</h1>
      </div>

      <MetricCards {...metrics} currency={currency} />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-card p-6">
          <h2 className="text-lg font-semibold text-foreground mb-4">
            Spending Trends
          </h2>
          <SpendingChart data={spendingData} currencySymbol={currencySymbol} />
        </div>
        <div className="glass-card p-6">
          <h2 className="text-lg font-semibold text-foreground mb-4">
            Category Breakdown
          </h2>
          <CategoryBreakdown data={categoryData} currencySymbol={currencySymbol} />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-card p-6">
          <h2 className="text-lg font-semibold text-foreground mb-4">
            Monthly Comparison
          </h2>
          <MonthlyComparison data={comparisonData} currencySymbol={currencySymbol} />
        </div>
        <div className="glass-card p-6">
          <h2 className="text-lg font-semibold text-foreground mb-4">
            Recent Transactions
          </h2>
          <RecentTransactions transactions={recentTransactions} />
        </div>
      </div>
    </div>
  );
}
