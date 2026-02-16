import { createAdminClient } from "@/lib/supabase/server";

type ToolHandler = (userId: string, args: Record<string, unknown>) => Promise<string>;

function getDateRange(period: string, dateFrom?: string, dateTo?: string) {
  const now = new Date();
  let start: string;
  let end: string;

  switch (period) {
    case "this_week": {
      const day = now.getDay();
      const diff = now.getDate() - day + (day === 0 ? -6 : 1);
      start = new Date(now.getFullYear(), now.getMonth(), diff).toISOString().split("T")[0];
      end = now.toISOString().split("T")[0];
      break;
    }
    case "this_month":
      start = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split("T")[0];
      end = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().split("T")[0];
      break;
    case "last_month":
      start = new Date(now.getFullYear(), now.getMonth() - 1, 1).toISOString().split("T")[0];
      end = new Date(now.getFullYear(), now.getMonth(), 0).toISOString().split("T")[0];
      break;
    case "this_year":
      start = new Date(now.getFullYear(), 0, 1).toISOString().split("T")[0];
      end = now.toISOString().split("T")[0];
      break;
    case "custom":
      start = (dateFrom as string) || new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split("T")[0];
      end = (dateTo as string) || now.toISOString().split("T")[0];
      break;
    default:
      start = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split("T")[0];
      end = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().split("T")[0];
  }

  return { start, end };
}

const handleGetTransactions: ToolHandler = async (userId, args) => {
  try {
    const supabase = createAdminClient();
    let query = supabase
      .from("transactions")
      .select("merchant, amount, currency, category, type, transaction_date, description")
      .eq("user_id", userId)
      .order("transaction_date", { ascending: false });

    if (args.category) query = query.eq("category", args.category as string);
    if (args.merchant) query = query.ilike("merchant", `%${args.merchant}%`);
    if (args.date_from) query = query.gte("transaction_date", args.date_from as string);
    if (args.date_to) query = query.lte("transaction_date", args.date_to as string);
    if (args.type) query = query.eq("type", args.type as string);

    const limit = typeof args.limit === "number" ? Math.min(args.limit, 50) : 20;
    query = query.limit(limit);

    const { data, error } = await query;
    if (error) return JSON.stringify({ error: error.message });
    return JSON.stringify({ transactions: data ?? [], count: data?.length ?? 0 });
  } catch (e) {
    return JSON.stringify({ error: String(e) });
  }
};

const handleGetSubscriptions: ToolHandler = async (userId, args) => {
  try {
    const supabase = createAdminClient();
    let query = supabase
      .from("subscriptions")
      .select("name, merchant, amount, currency, billing_cycle, next_billing_date, category, status")
      .eq("user_id", userId)
      .order("amount", { ascending: false });

    const activeOnly = args.active_only !== false;
    if (activeOnly) query = query.eq("status", "active");

    const { data, error } = await query;
    if (error) return JSON.stringify({ error: error.message });
    return JSON.stringify({ subscriptions: data ?? [], count: data?.length ?? 0 });
  } catch (e) {
    return JSON.stringify({ error: String(e) });
  }
};

const handleGetSpendingSummary: ToolHandler = async (userId, args) => {
  try {
    const supabase = createAdminClient();
    const { start, end } = getDateRange(
      args.period as string,
      args.date_from as string | undefined,
      args.date_to as string | undefined,
    );

    const { data, error } = await supabase
      .from("transactions")
      .select("amount, category, type")
      .eq("user_id", userId)
      .gte("transaction_date", start)
      .lte("transaction_date", end)
      .neq("type", "refund");

    if (error) return JSON.stringify({ error: error.message });

    const txns = data ?? [];
    const total = txns.reduce((s, t) => s + Number(t.amount), 0);
    const categoryBreakdown: Record<string, number> = {};
    for (const t of txns) {
      const cat = t.category || "other";
      categoryBreakdown[cat] = (categoryBreakdown[cat] || 0) + Number(t.amount);
    }

    return JSON.stringify({
      period: args.period,
      date_range: { from: start, to: end },
      total_spend: Math.round(total * 100) / 100,
      transaction_count: txns.length,
      category_breakdown: categoryBreakdown,
    });
  } catch (e) {
    return JSON.stringify({ error: String(e) });
  }
};

const handleComparePeriods: ToolHandler = async (userId, args) => {
  try {
    const supabase = createAdminClient();
    const monthA = args.month_a as string;
    const monthB = args.month_b as string;

    const [yearA, monA] = monthA.split("-").map(Number);
    const [yearB, monB] = monthB.split("-").map(Number);

    const startA = new Date(yearA, monA - 1, 1).toISOString().split("T")[0];
    const endA = new Date(yearA, monA, 0).toISOString().split("T")[0];
    const startB = new Date(yearB, monB - 1, 1).toISOString().split("T")[0];
    const endB = new Date(yearB, monB, 0).toISOString().split("T")[0];

    const [resA, resB] = await Promise.all([
      supabase
        .from("transactions")
        .select("amount, category")
        .eq("user_id", userId)
        .gte("transaction_date", startA)
        .lte("transaction_date", endA)
        .neq("type", "refund"),
      supabase
        .from("transactions")
        .select("amount, category")
        .eq("user_id", userId)
        .gte("transaction_date", startB)
        .lte("transaction_date", endB)
        .neq("type", "refund"),
    ]);

    if (resA.error) return JSON.stringify({ error: resA.error.message });
    if (resB.error) return JSON.stringify({ error: resB.error.message });

    const aggregate = (txns: typeof resA.data) => {
      const items = txns ?? [];
      const total = items.reduce((s, t) => s + Number(t.amount), 0);
      const cats: Record<string, number> = {};
      for (const t of items) {
        const cat = t.category || "other";
        cats[cat] = (cats[cat] || 0) + Number(t.amount);
      }
      return { total: Math.round(total * 100) / 100, count: items.length, categories: cats };
    };

    const a = aggregate(resA.data);
    const b = aggregate(resB.data);

    return JSON.stringify({
      month_a: { month: monthA, ...a },
      month_b: { month: monthB, ...b },
      difference: Math.round((b.total - a.total) * 100) / 100,
      percent_change: a.total > 0 ? Math.round(((b.total - a.total) / a.total) * 10000) / 100 : null,
    });
  } catch (e) {
    return JSON.stringify({ error: String(e) });
  }
};

const handleFindSavings: ToolHandler = async (userId) => {
  try {
    const supabase = createAdminClient();
    const now = new Date();
    const threeMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 3, 1).toISOString().split("T")[0];

    const [subsRes, txnRes] = await Promise.all([
      supabase
        .from("subscriptions")
        .select("name, merchant, amount, currency, billing_cycle, status, category")
        .eq("user_id", userId)
        .eq("status", "active")
        .order("amount", { ascending: false }),
      supabase
        .from("transactions")
        .select("merchant, amount, category")
        .eq("user_id", userId)
        .gte("transaction_date", threeMonthsAgo)
        .neq("type", "refund")
        .order("amount", { ascending: false })
        .limit(100),
    ]);

    if (subsRes.error) return JSON.stringify({ error: subsRes.error.message });
    if (txnRes.error) return JSON.stringify({ error: txnRes.error.message });

    const subs = subsRes.data ?? [];
    const txns = txnRes.data ?? [];

    const monthlySubCost = subs.reduce((s, sub) => {
      let monthly = Number(sub.amount);
      if (sub.billing_cycle === "yearly") monthly /= 12;
      if (sub.billing_cycle === "quarterly") monthly /= 3;
      if (sub.billing_cycle === "weekly") monthly *= 4;
      return s + monthly;
    }, 0);

    const merchantSpend: Record<string, number> = {};
    for (const t of txns) {
      merchantSpend[t.merchant] = (merchantSpend[t.merchant] || 0) + Number(t.amount);
    }
    const topMerchants = Object.entries(merchantSpend)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 10)
      .map(([name, amount]) => ({ name, amount_last_3_months: Math.round(amount * 100) / 100 }));

    return JSON.stringify({
      active_subscriptions: subs,
      monthly_subscription_cost: Math.round(monthlySubCost * 100) / 100,
      top_merchants_last_3_months: topMerchants,
    });
  } catch (e) {
    return JSON.stringify({ error: String(e) });
  }
};

const handleCategorizeSpending: ToolHandler = async (userId, args) => {
  try {
    const supabase = createAdminClient();
    const period = (args.period as string) || "this_month";
    const { start, end } = getDateRange(period);

    const { data, error } = await supabase
      .from("transactions")
      .select("merchant, amount, transaction_date, description")
      .eq("user_id", userId)
      .eq("category", args.category as string)
      .gte("transaction_date", start)
      .lte("transaction_date", end)
      .neq("type", "refund")
      .order("amount", { ascending: false });

    if (error) return JSON.stringify({ error: error.message });

    const txns = data ?? [];
    const total = txns.reduce((s, t) => s + Number(t.amount), 0);

    const merchantBreakdown: Record<string, { count: number; total: number }> = {};
    for (const t of txns) {
      if (!merchantBreakdown[t.merchant]) merchantBreakdown[t.merchant] = { count: 0, total: 0 };
      merchantBreakdown[t.merchant].count++;
      merchantBreakdown[t.merchant].total += Number(t.amount);
    }

    return JSON.stringify({
      category: args.category,
      period,
      total_spend: Math.round(total * 100) / 100,
      transaction_count: txns.length,
      merchant_breakdown: merchantBreakdown,
      transactions: txns.slice(0, 20),
    });
  } catch (e) {
    return JSON.stringify({ error: String(e) });
  }
};

const handlePredictUpcoming: ToolHandler = async (userId, args) => {
  try {
    const supabase = createAdminClient();
    const days = typeof args.days === "number" ? args.days : 30;
    const now = new Date();
    const futureDate = new Date(now.getTime() + days * 86400000).toISOString().split("T")[0];
    const today = now.toISOString().split("T")[0];

    const { data, error } = await supabase
      .from("subscriptions")
      .select("name, merchant, amount, currency, billing_cycle, next_billing_date, category")
      .eq("user_id", userId)
      .eq("status", "active")
      .gte("next_billing_date", today)
      .lte("next_billing_date", futureDate)
      .order("next_billing_date", { ascending: true });

    if (error) return JSON.stringify({ error: error.message });

    const upcoming = data ?? [];
    const totalExpected = upcoming.reduce((s, sub) => s + Number(sub.amount), 0);

    return JSON.stringify({
      days_ahead: days,
      upcoming_charges: upcoming,
      total_expected: Math.round(totalExpected * 100) / 100,
      count: upcoming.length,
    });
  } catch (e) {
    return JSON.stringify({ error: String(e) });
  }
};

const toolHandlers: Record<string, ToolHandler> = {
  get_transactions: handleGetTransactions,
  get_subscriptions: handleGetSubscriptions,
  get_spending_summary: handleGetSpendingSummary,
  compare_periods: handleComparePeriods,
  find_savings: handleFindSavings,
  categorize_spending: handleCategorizeSpending,
  predict_upcoming: handlePredictUpcoming,
};

export async function executeTool(
  name: string,
  userId: string,
  args: Record<string, unknown>,
): Promise<string> {
  const handler = toolHandlers[name];
  if (!handler) return JSON.stringify({ error: `Unknown tool: ${name}` });
  return handler(userId, args);
}
