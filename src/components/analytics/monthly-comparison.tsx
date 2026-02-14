"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";

interface MonthlyComparisonProps {
  data: { month: string; subscription: number; one_time: number }[];
  currencySymbol?: string;
}

export function MonthlyComparison({ data, currencySymbol = "$" }: MonthlyComparisonProps) {
  const hasData = data.some((d) => d.subscription > 0 || d.one_time > 0);

  if (!hasData) {
    return (
      <div className="h-64 rounded-lg bg-muted/10 flex items-center justify-center text-muted-foreground text-sm">
        Add transactions to see monthly comparison
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={256}>
      <BarChart data={data} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="hsl(215, 25%, 16%)" />
        <XAxis
          dataKey="month"
          tick={{ fill: "hsl(215, 14%, 65%)", fontSize: 12 }}
          axisLine={{ stroke: "hsl(215, 25%, 16%)" }}
          tickLine={false}
        />
        <YAxis
          tick={{ fill: "hsl(215, 14%, 65%)", fontSize: 12 }}
          axisLine={false}
          tickLine={false}
          tickFormatter={(v) => `${currencySymbol}${v}`}
        />
        <Tooltip
          contentStyle={{
            backgroundColor: "hsl(213, 30%, 10%)",
            border: "1px solid hsl(215, 25%, 16%)",
            borderRadius: "8px",
            color: "hsl(210, 20%, 98%)",
          }}
          formatter={(value) => [`${currencySymbol}${Number(value).toFixed(2)}`]}
        />
        <Legend wrapperStyle={{ color: "hsl(215, 14%, 65%)", fontSize: 12 }} />
        <Bar
          dataKey="subscription"
          name="Subscriptions"
          fill="hsl(217, 91%, 60%)"
          radius={[4, 4, 0, 0]}
        />
        <Bar
          dataKey="one_time"
          name="One-time"
          fill="hsl(160, 84%, 39%)"
          radius={[4, 4, 0, 0]}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}
