import type { OpenAIFunctionDef } from "@/types/ai";

const categoryEnum = [
  "streaming", "music", "gaming", "software", "cloud_storage",
  "productivity", "news_media", "fitness", "food_delivery",
  "transportation", "shopping", "insurance", "utilities",
  "education", "finance", "health", "communication", "other",
];

export const aiTools: OpenAIFunctionDef[] = [
  {
    type: "function",
    function: {
      name: "get_transactions",
      description:
        "Fetch the user's transactions with optional filters. Returns a list of transactions with merchant, amount, category, date, and type.",
      parameters: {
        type: "object",
        properties: {
          category: {
            type: "string",
            enum: categoryEnum,
            description: "Filter by spending category",
          },
          merchant: {
            type: "string",
            description: "Filter by merchant name (partial match)",
          },
          date_from: {
            type: "string",
            description: "Start date filter (YYYY-MM-DD)",
          },
          date_to: {
            type: "string",
            description: "End date filter (YYYY-MM-DD)",
          },
          type: {
            type: "string",
            enum: ["subscription", "one_time", "recurring", "refund"],
            description: "Filter by transaction type",
          },
          limit: {
            type: "number",
            description: "Max number of transactions to return (default 20)",
          },
        },
        required: [],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_subscriptions",
      description:
        "Fetch the user's subscriptions. Returns name, merchant, amount, billing cycle, next billing date, category, and status.",
      parameters: {
        type: "object",
        properties: {
          active_only: {
            type: "boolean",
            description: "If true, only return active subscriptions (default true)",
          },
        },
        required: [],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_spending_summary",
      description:
        "Get an aggregated spending summary for a period. Returns total spend, transaction count, and category breakdown.",
      parameters: {
        type: "object",
        properties: {
          period: {
            type: "string",
            enum: ["this_week", "this_month", "last_month", "this_year", "custom"],
            description: "The time period to summarize",
          },
          date_from: {
            type: "string",
            description: "Start date for custom period (YYYY-MM-DD). Required if period is 'custom'.",
          },
          date_to: {
            type: "string",
            description: "End date for custom period (YYYY-MM-DD). Required if period is 'custom'.",
          },
        },
        required: ["period"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "compare_periods",
      description:
        "Compare spending between two months. Returns total spend, transaction count, and category breakdown for each month plus the difference.",
      parameters: {
        type: "object",
        properties: {
          month_a: {
            type: "string",
            description: "First month to compare (YYYY-MM)",
          },
          month_b: {
            type: "string",
            description: "Second month to compare (YYYY-MM)",
          },
        },
        required: ["month_a", "month_b"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "find_savings",
      description:
        "Analyze subscriptions and top expenses to identify potential savings opportunities. Returns subscription costs, top spending categories, and suggestions.",
      parameters: {
        type: "object",
        properties: {},
        required: [],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "categorize_spending",
      description:
        "Drill into a specific spending category. Returns transactions in that category with merchant breakdown and totals.",
      parameters: {
        type: "object",
        properties: {
          category: {
            type: "string",
            enum: categoryEnum,
            description: "The category to analyze",
          },
          period: {
            type: "string",
            enum: ["this_month", "last_month", "this_year"],
            description: "Time period (default this_month)",
          },
        },
        required: ["category"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "predict_upcoming",
      description:
        "Forecast upcoming subscription charges for the next N days based on billing cycles and next billing dates.",
      parameters: {
        type: "object",
        properties: {
          days: {
            type: "number",
            description: "Number of days to look ahead (default 30)",
          },
        },
        required: [],
      },
    },
  },
];
