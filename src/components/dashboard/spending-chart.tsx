"use client";

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

interface SpendingChartProps {
  data: { month: string; amount: number }[];
  currencySymbol?: string;
}

export function SpendingChart({ data, currencySymbol = "$" }: SpendingChartProps) {
  const hasData = data.some((d) => d.amount > 0);

  if (!hasData) {
    return (
      <div className="h-64 rounded-lg bg-muted/10 flex items-center justify-center text-muted-foreground text-sm">
        Add transactions to see spending trends
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={256}>
      <AreaChart data={data} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
        <defs>
          <linearGradient id="spending" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="hsl(217, 91%, 60%)" stopOpacity={0.3} />
            <stop offset="95%" stopColor="hsl(217, 91%, 60%)" stopOpacity={0} />
          </linearGradient>
        </defs>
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
          formatter={(value) => [`${currencySymbol}${Number(value).toFixed(2)}`, "Spending"]}
        />
        <Area
          type="monotone"
          dataKey="amount"
          stroke="hsl(217, 91%, 60%)"
          strokeWidth={2}
          fill="url(#spending)"
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
