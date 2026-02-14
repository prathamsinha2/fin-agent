"use client";

import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { CATEGORY_LABELS } from "@/lib/constants";

interface CategoryBreakdownProps {
  data: { category: string; amount: number }[];
  currencySymbol?: string;
}

const COLORS = [
  "hsl(217, 91%, 60%)",
  "hsl(160, 84%, 39%)",
  "hsl(258, 90%, 66%)",
  "hsl(38, 92%, 50%)",
  "hsl(0, 84%, 60%)",
  "hsl(187, 100%, 50%)",
  "hsl(280, 70%, 55%)",
  "hsl(120, 60%, 45%)",
];

export function CategoryBreakdown({ data, currencySymbol = "$" }: CategoryBreakdownProps) {
  if (data.length === 0) {
    return (
      <div className="h-72 rounded-lg bg-muted/10 flex items-center justify-center text-muted-foreground text-sm">
        Add transactions to see category breakdown
      </div>
    );
  }

  const chartData = data.map((d) => ({
    name: CATEGORY_LABELS[d.category as keyof typeof CATEGORY_LABELS] ?? d.category,
    value: d.amount,
  }));

  return (
    <ResponsiveContainer width="100%" height={288}>
      <PieChart>
        <Pie
          data={chartData}
          cx="50%"
          cy="50%"
          innerRadius={60}
          outerRadius={100}
          paddingAngle={3}
          dataKey="value"
        >
          {chartData.map((_, index) => (
            <Cell key={index} fill={COLORS[index % COLORS.length]} />
          ))}
        </Pie>
        <Tooltip
          contentStyle={{
            backgroundColor: "hsl(213, 30%, 10%)",
            border: "1px solid hsl(215, 25%, 16%)",
            borderRadius: "8px",
            color: "hsl(210, 20%, 98%)",
          }}
          formatter={(value) => [`${currencySymbol}${Number(value).toFixed(2)}`]}
        />
        <Legend
          wrapperStyle={{ color: "hsl(215, 14%, 65%)", fontSize: 12 }}
        />
      </PieChart>
    </ResponsiveContainer>
  );
}
