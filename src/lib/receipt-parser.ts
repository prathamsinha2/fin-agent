export interface EmailData {
  subject: string;
  from: string;
  snippet: string;
  body: string;
  receivedAt: string;
}

export interface ParsedReceipt {
  merchant: string | null;
  amount: number | null;
  currency: string;
  isSubscription: boolean;
  billingCycle: "monthly" | "quarterly" | "yearly" | "weekly" | null;
  category: string | null;
}

export interface ParseResult {
  parsed: ParsedReceipt;
  isFinancial: boolean;
}

// --- Email body extraction ---

interface MimePart {
  mimeType?: string | null;
  body?: { data?: string | null; size?: number | null } | null;
  parts?: MimePart[] | null;
  headers?: { name?: string | null; value?: string | null }[] | null;
}

function findPartsByMimeType(payload: MimePart, mimeType: string): MimePart[] {
  const results: MimePart[] = [];
  if (payload.mimeType === mimeType && payload.body?.data) {
    results.push(payload);
  }
  if (payload.parts) {
    for (const part of payload.parts) {
      results.push(...findPartsByMimeType(part, mimeType));
    }
  }
  return results;
}

function decodeBase64Url(data: string): string {
  const base64 = data.replace(/-/g, "+").replace(/_/g, "/");
  return Buffer.from(base64, "base64").toString("utf-8");
}

function stripHtml(html: string): string {
  let text = html;
  // Remove style and script blocks
  text = text.replace(/<style[\s\S]*?<\/style>/gi, "");
  text = text.replace(/<script[\s\S]*?<\/script>/gi, "");
  // Replace br/p/div/tr with newlines
  text = text.replace(/<(?:br|\/p|\/div|\/tr|\/li)[^>]*>/gi, "\n");
  // Remove all remaining tags
  text = text.replace(/<[^>]+>/g, "");
  // Decode common HTML entities
  text = text.replace(/&nbsp;/gi, " ");
  text = text.replace(/&amp;/gi, "&");
  text = text.replace(/&lt;/gi, "<");
  text = text.replace(/&gt;/gi, ">");
  text = text.replace(/&quot;/gi, '"');
  text = text.replace(/&#(\d+);/g, (_, n) => String.fromCharCode(parseInt(n)));
  text = text.replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCharCode(parseInt(n, 16)));
  // Collapse whitespace
  text = text.replace(/[ \t]+/g, " ");
  text = text.replace(/\n{3,}/g, "\n\n");
  return text.trim();
}

const MAX_BODY_LENGTH = 4000;

export function extractEmailBody(payload: MimePart | undefined | null): string {
  if (!payload) return "";

  // Try text/plain first
  const plainParts = findPartsByMimeType(payload, "text/plain");
  if (plainParts.length > 0 && plainParts[0].body?.data) {
    return decodeBase64Url(plainParts[0].body.data).slice(0, MAX_BODY_LENGTH);
  }

  // Fall back to text/html
  const htmlParts = findPartsByMimeType(payload, "text/html");
  if (htmlParts.length > 0 && htmlParts[0].body?.data) {
    const html = decodeBase64Url(htmlParts[0].body.data);
    return stripHtml(html).slice(0, MAX_BODY_LENGTH);
  }

  // Simple message with body directly on payload
  if (payload.body?.data) {
    return decodeBase64Url(payload.body.data).slice(0, MAX_BODY_LENGTH);
  }

  return "";
}

// --- Known services and patterns ---

const SUBSCRIPTION_SERVICES: Record<string, { category: string; billingCycle?: string }> = {
  netflix: { category: "streaming" },
  hotstar: { category: "streaming" },
  "disney+": { category: "streaming" },
  "disney plus": { category: "streaming" },
  "amazon prime": { category: "streaming" },
  "prime video": { category: "streaming" },
  spotify: { category: "music" },
  "youtube premium": { category: "streaming" },
  "youtube music": { category: "music" },
  "apple music": { category: "music" },
  "apple tv": { category: "streaming" },
  playstation: { category: "gaming" },
  "ps plus": { category: "gaming" },
  xbox: { category: "gaming" },
  "game pass": { category: "gaming" },
  "google one": { category: "cloud_storage" },
  icloud: { category: "cloud_storage" },
  dropbox: { category: "cloud_storage" },
  github: { category: "software" },
  notion: { category: "productivity" },
  chatgpt: { category: "software" },
  openai: { category: "software" },
  claude: { category: "software" },
  figma: { category: "software" },
  canva: { category: "software" },
  jio: { category: "communication" },
  airtel: { category: "communication" },
  vi: { category: "communication" },
  vodafone: { category: "communication" },
  swiggy: { category: "food_delivery" },
  zomato: { category: "food_delivery" },
  uber: { category: "transportation" },
  ola: { category: "transportation" },
};

const BANK_SENDER_PATTERN = /(?:hdfcbank|icicibank|sbi|axisbank|kotak|yesbank|pnb|bobfinancial|indusind|idfc|rbl|federalbank|iob|canarabank|unionbankofindia|bandhanbank)/i;
const BANK_MERCHANT_PATTERN = /(?:at|to|for|towards|paid to)\s+([A-Z][A-Za-z0-9\s&.'-]+?)(?:\s+on|\s+via|\s+ref|\s+using|\.|$)/;

const CURRENCY_AMOUNT_PATTERNS: [RegExp, string][] = [
  [/(?:debited|debit)\s*(?:by|of|for)?\s*(?:₹|Rs\.?|INR)\s*([\d,]+\.?\d*)/i, "INR"],
  [/(?:₹|Rs\.?|INR)\s*([\d,]+\.?\d*)\s*(?:debited|spent|withdrawn|charged)/i, "INR"],
  [/(?:spent|paid)\s*(?:₹|Rs\.?|INR)\s*([\d,]+\.?\d*)/i, "INR"],
  [/(?:total|amount|paid|charged|payment)[:\s]*(?:₹|Rs\.?|INR)\s*([\d,]+\.?\d*)/i, "INR"],
  [/(?:₹|Rs\.?)\s*([\d,]+\.?\d*)/i, "INR"],
  [/(?:INR)\s*([\d,]+\.?\d*)/i, "INR"],
  [/([\d,]+\.?\d{0,2})\s*(?:INR)/i, "INR"],
  [/(?:total|amount charged|payment of|charged|order total|grand total|you paid)[:\s]*\$\s*([\d,]+\.?\d*)/i, "USD"],
  [/\$\s*([\d,]+\.\d{2})/, "USD"],
  [/(?:USD)\s*([\d,]+\.?\d*)/i, "USD"],
  [/([\d,]+\.\d{2})\s*(?:USD)/i, "USD"],
  [/(?:€)\s*([\d,]+\.?\d*)/i, "EUR"],
  [/(?:EUR)\s*([\d,]+\.?\d*)/i, "EUR"],
  [/(?:£)\s*([\d,]+\.?\d*)/i, "GBP"],
  [/(?:GBP)\s*([\d,]+\.?\d*)/i, "GBP"],
];

const SUBSCRIPTION_KEYWORDS = /subscription|renewal|renew|recurring|billing cycle|monthly plan|annual plan|yearly plan|auto.?renew|membership/i;
const BILLING_CYCLE_PATTERNS: [RegExp, "monthly" | "quarterly" | "yearly" | "weekly"][] = [
  [/yearly|annual|per year|\/year|\/yr/i, "yearly"],
  [/quarterly|every 3 months|per quarter/i, "quarterly"],
  [/monthly|per month|\/month|\/mo/i, "monthly"],
  [/weekly|per week|\/week/i, "weekly"],
];

function detectSubscriptionService(text: string): { category: string; billingCycle?: string } | null {
  const lower = text.toLowerCase();
  for (const [service, info] of Object.entries(SUBSCRIPTION_SERVICES)) {
    if (lower.includes(service)) return info;
  }
  return null;
}

function detectBillingCycle(text: string): "monthly" | "quarterly" | "yearly" | "weekly" | null {
  for (const [pattern, cycle] of BILLING_CYCLE_PATTERNS) {
    if (pattern.test(text)) return cycle;
  }
  return null;
}

// --- Regex parser ---

export function parseReceiptRegex(email: EmailData): ParsedReceipt {
  const text = `${email.subject} ${email.body || email.snippet} ${email.from}`;

  let amount: number | null = null;
  let detectedCurrency = "INR";
  for (const [pattern, currency] of CURRENCY_AMOUNT_PATTERNS) {
    const match = text.match(pattern);
    if (match) {
      amount = parseFloat(match[1].replace(/,/g, ""));
      if (amount > 0 && amount < 10_000_000) {
        detectedCurrency = currency;
        break;
      }
      amount = null;
    }
  }

  let merchant: string | null = null;
  const isBankEmail = BANK_SENDER_PATTERN.test(email.from);

  if (isBankEmail) {
    const merchantMatch = text.match(BANK_MERCHANT_PATTERN);
    if (merchantMatch) {
      merchant = merchantMatch[1].trim();
    }
    if (!merchant) {
      const serviceMatch = detectSubscriptionService(text);
      if (serviceMatch) {
        const lower = text.toLowerCase();
        for (const service of Object.keys(SUBSCRIPTION_SERVICES)) {
          if (lower.includes(service)) {
            merchant = service.charAt(0).toUpperCase() + service.slice(1);
            break;
          }
        }
      }
    }
    if (!merchant) {
      const fromMatch = email.from.match(/^(.+?)\s*</);
      if (fromMatch) merchant = fromMatch[1].replace(/"/g, "").trim();
    }
  } else {
    const fromMatch = email.from.match(/^(.+?)\s*</);
    if (fromMatch) {
      merchant = fromMatch[1].replace(/"/g, "").trim();
    } else {
      const domainMatch = email.from.match(/@([\w.-]+)/);
      if (domainMatch) {
        merchant = domainMatch[1].split(".")[0];
        merchant = merchant.charAt(0).toUpperCase() + merchant.slice(1);
      }
    }
  }

  const serviceMatch = detectSubscriptionService(text);
  const isSubscription = !!serviceMatch || SUBSCRIPTION_KEYWORDS.test(text);
  const billingCycle = detectBillingCycle(text) || (isSubscription ? "monthly" : null);
  const category = serviceMatch?.category ?? null;

  return { merchant, amount, currency: detectedCurrency, isSubscription, billingCycle, category };
}

// --- Balanced JSON extraction ---

function extractJsonObject(text: string): string | null {
  const start = text.indexOf("{");
  if (start === -1) return null;

  let depth = 0;
  for (let i = start; i < text.length; i++) {
    const ch = text[i];
    if (ch === "{") depth++;
    else if (ch === "}") {
      depth--;
      if (depth === 0) return text.slice(start, i + 1);
    }
  }
  return null;
}

// --- Post-parse validation ---

const VALID_CATEGORIES = new Set([
  "streaming", "music", "gaming", "software", "cloud_storage", "productivity",
  "news_media", "fitness", "food_delivery", "transportation", "shopping",
  "insurance", "utilities", "education", "finance", "health", "communication", "other",
]);

const VALID_BILLING_CYCLES = new Set(["monthly", "quarterly", "yearly", "weekly"]);

const SUSPICIOUS_NAMES = new Set([
  "unknown", "n/a", "na", "null", "none", "undefined", "merchant", "company",
  "store", "service", "the merchant", "the company",
]);

function validateParsedReceipt(
  parsed: { merchant?: string | null; amount?: number | null; currency?: string; isFinancial?: boolean; isSubscription?: boolean; billingCycle?: string | null; category?: string | null },
  email: EmailData
): { receipt: ParsedReceipt; isFinancial: boolean } {
  // Non-financial email — skip
  if (parsed.isFinancial === false) {
    return {
      receipt: { merchant: null, amount: null, currency: "INR", isSubscription: false, billingCycle: null, category: null },
      isFinancial: false,
    };
  }

  const emailText = `${email.subject} ${email.body || email.snippet} ${email.from}`.toLowerCase();

  // Validate amount: must appear in the email text
  let amount: number | null = typeof parsed.amount === "number" ? parsed.amount : null;
  if (amount !== null) {
    if (amount <= 0 || amount > 10_000_000) {
      amount = null;
    } else {
      // Check that this number appears somewhere in the email
      const amountStr = amount.toString();
      const amountNoDecimals = Math.floor(amount).toString();
      const amountFormatted = amount.toLocaleString("en-IN");
      if (
        !emailText.includes(amountStr) &&
        !emailText.includes(amountNoDecimals) &&
        !emailText.includes(amountFormatted) &&
        !emailText.includes(amount.toFixed(2))
      ) {
        console.log("[Validation] Amount not found in email text, nulling:", amount);
        amount = null;
      }
    }
  }

  // Validate merchant
  let merchant: string | null = parsed.merchant ?? null;
  if (merchant) {
    if (SUSPICIOUS_NAMES.has(merchant.toLowerCase().trim())) {
      console.log("[Validation] Suspicious merchant name, nulling:", merchant);
      merchant = null;
    } else {
      // Check that at least one word of the merchant name appears in email
      const merchantWords = merchant.toLowerCase().split(/\s+/).filter((w) => w.length > 2);
      const anyWordFound = merchantWords.some((word) => emailText.includes(word));
      if (merchantWords.length > 0 && !anyWordFound) {
        console.log("[Validation] Merchant not found in email text, nulling:", merchant);
        merchant = null;
      }
    }
  }

  // Validate currency: must be 3-letter ISO code
  let currency = parsed.currency ?? "INR";
  if (!/^[A-Z]{3}$/.test(currency)) {
    currency = "INR";
  }

  // Validate category
  const category = parsed.category && VALID_CATEGORIES.has(parsed.category) ? parsed.category : null;

  // Validate billing cycle
  const billingCycle = parsed.billingCycle && VALID_BILLING_CYCLES.has(parsed.billingCycle)
    ? (parsed.billingCycle as "monthly" | "quarterly" | "yearly" | "weekly")
    : null;

  return {
    receipt: {
      merchant,
      amount,
      currency,
      isSubscription: parsed.isSubscription === true,
      billingCycle,
      category,
    },
    isFinancial: true,
  };
}

// --- Gemini AI parser ---

let lastCallTime = 0;
const MIN_DELAY_MS = 250;

async function rateLimitedFetch(url: string, options: RequestInit, maxRetries = 3): Promise<Response> {
  const now = Date.now();
  const elapsed = now - lastCallTime;
  if (elapsed < MIN_DELAY_MS) {
    await new Promise((r) => setTimeout(r, MIN_DELAY_MS - elapsed));
  }
  lastCallTime = Date.now();

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const res = await fetch(url, options);
    if (res.status === 429 && attempt < maxRetries) {
      const backoff = Math.pow(2, attempt + 1) * 1000;
      await new Promise((r) => setTimeout(r, backoff));
      continue;
    }
    return res;
  }
  return fetch(url, options);
}

export async function parseReceiptAI(
  email: EmailData
): Promise<{ receipt: ParsedReceipt; isFinancial: boolean } | null> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  const bodyText = (email.body || email.snippet).slice(0, MAX_BODY_LENGTH);

  const prompt = `You are a financial email parser. Analyze the email below and extract financial transaction details.

Return ONLY valid JSON with these keys:
- isFinancial: boolean (true ONLY if this email is about an actual financial transaction, payment, charge, bill, or subscription)
- merchant: string | null (clean company/service name)
- amount: number | null (the exact amount charged/debited/paid)
- currency: string (3-letter ISO code like "INR", "USD")
- isSubscription: boolean (true only if clearly a recurring subscription/membership/plan)
- billingCycle: "monthly" | "quarterly" | "yearly" | "weekly" | null
- category: one of "streaming", "music", "gaming", "software", "cloud_storage", "productivity", "news_media", "fitness", "food_delivery", "transportation", "shopping", "insurance", "utilities", "education", "finance", "health", "communication", "other" | null

CRITICAL RULES — follow these exactly:
1. ONLY extract data that is EXPLICITLY stated in the email text. NEVER guess or infer amounts, merchant names, or other fields.
2. If the amount is not clearly stated as a number in the email, set amount to null.
3. If the merchant/company name is not clearly identifiable, set merchant to null.
4. If ANY field is uncertain, use null. Do NOT fabricate data.
5. Set isFinancial to false for: OTP/verification codes, password resets, marketing/promotional emails, newsletters, shipping/delivery tracking updates, account notifications, social media alerts, login alerts.
6. For bank emails (HDFC, ICICI, SBI, Axis, Kotak, etc.) about debits/transactions, extract the ACTUAL merchant/payee, NOT the bank name.
7. For credit card statements/bills, set merchant to the card provider (e.g. "HDFC Credit Card"), category to "finance".
8. Only set isSubscription to true if the email explicitly mentions subscription, renewal, recurring, membership, or plan.

Subject: ${email.subject}
From: ${email.from}
Body:
${bodyText}`;

  console.log("[Gemini] Input:", { subject: email.subject, from: email.from, bodyLength: bodyText.length });

  try {
    const res = await rateLimitedFetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0, maxOutputTokens: 512 },
        }),
      }
    );

    if (!res.ok) {
      console.log("[Gemini] Error: status", res.status);
      return null;
    }

    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
    console.log("[Gemini] Raw output:", text.slice(0, 500));

    const jsonStr = extractJsonObject(text);
    if (!jsonStr) {
      console.log("[Gemini] Error: no JSON found in response");
      return null;
    }

    const parsed = JSON.parse(jsonStr);
    console.log("[Gemini] Parsed:", parsed);

    return validateParsedReceipt(parsed, email);
  } catch (err) {
    console.log("[Gemini] Error: parse/fetch failure", err);
    return null;
  }
}

// --- Main entry point ---

export async function parseReceipt(email: EmailData): Promise<ParseResult> {
  const regexResult = parseReceiptRegex(email);

  const aiResult = await parseReceiptAI(email);
  if (aiResult) {
    if (!aiResult.isFinancial) {
      console.log("[Gemini] Non-financial email, skipping:", email.subject);
      return { parsed: aiResult.receipt, isFinancial: false };
    }

    const merged: ParsedReceipt = {
      merchant: aiResult.receipt.merchant ?? regexResult.merchant,
      amount: aiResult.receipt.amount ?? regexResult.amount,
      currency: aiResult.receipt.currency ?? regexResult.currency,
      isSubscription: aiResult.receipt.isSubscription || regexResult.isSubscription,
      billingCycle: aiResult.receipt.billingCycle ?? regexResult.billingCycle,
      category: aiResult.receipt.category ?? regexResult.category,
    };
    console.log("[Gemini] Merged result:", { regex: regexResult, ai: aiResult.receipt, merged });
    return { parsed: merged, isFinancial: true };
  }

  console.log("[Gemini] AI failed, using regex only:", regexResult);
  return { parsed: regexResult, isFinancial: true };
}
