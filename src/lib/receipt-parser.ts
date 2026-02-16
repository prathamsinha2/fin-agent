import type { SyncLogger } from "@/lib/sync-logger";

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
  paymentMode: "upi" | "credit_card" | "debit_card" | "net_banking" | "wallet" | "auto_debit" | "other" | null;
  paymentSource: string | null;
}

export interface ParseResult {
  parsed: ParsedReceipt;
  isFinancial: boolean;
  rateLimited?: boolean;
}

// --- Discriminated AI result type ---

export type AIParseResult =
  | { status: "success"; receipt: ParsedReceipt; isFinancial: boolean }
  | { status: "rate_limited" }
  | { status: "error" };

class RateLimitError extends Error {
  override name = "RateLimitError";
}

class DailyLimitError extends RateLimitError {
  override name = "DailyLimitError";
}

// --- Pre-filter for obviously non-financial emails ---

const NON_FINANCIAL_PATTERN = /\b(OTP|one.time.password|verification code|verify your|reset password|reset your|delivery update|out for delivery|shipped|tracking)\b/i;

const PROMOTIONAL_PATTERN = /\b(% off|%off|flat \d+|upto \d+|up to \d+% off|sale live|flash sale|big billion|great indian|deal of|deals on|shop now|buy now|limited time|hurry|coupon|promo code|voucher|cashback offer|earn cashback|rewards? points?|refer and earn|invite and earn|free trial|try free|exclusive offer|special offer|best deals|top picks|trending now|new arrivals?|just launched|launching soon|pre-?order|wishlist|add to cart|grab now|don.t miss|last chance|ending soon|mega sale|clearance|super saver|price drop|lowest price|starting at|starts at|from ₹|only ₹.*onwards|check out|explore now|discover|recommended for you|picks for you|you may also like|similar products?|top rated|bestseller)\b/i;

const NEWS_PATTERN = /\b(daily digest|daily briefing|morning briefing|evening briefing|news alert|breaking news|newsletter|weekly roundup|weekly digest|daily newsletter|weekly newsletter|monthly newsletter|top stories|headlines|editor.s pick|in the news|news update|daily update|market update|morning update|evening update|news recap|daily recap|weekly recap|read more stories|more stories|trending stories|opinion|editorial)\b/i;

const NEWS_SENDER_PATTERN = /\b(substack|medium|nytimes|washingtonpost|bbc|cnn|reuters|bloomberg|economist|guardian|forbes|techcrunch|theverge|wired|arstechnica|hackernews|morningbrew|themorningcontext|inshorts|dailyhunt|moneycontrol|livemint|economictimes|ndtv|thehindu|indianexpress|firstpost|scroll\.in|thewire|newslaundry|theprint|quartz)\b/i;

export function isObviouslyNonFinancial(email: EmailData): boolean {
  const subject = email.subject;
  const from = email.from;

  // Never pre-filter bank or payment service senders — let AI decide
  if (BANK_SENDER_PATTERN.test(from) || /phonepe|paytm|gpay|google pay|cred|bhim|amazonpay|razorpay|upi/i.test(from)) {
    return false;
  }

  // Only check subject for non-financial patterns (body often has "OTP"/"verification" in footers)
  if (NON_FINANCIAL_PATTERN.test(subject)) return true;

  if (PROMOTIONAL_PATTERN.test(subject)) return true;

  // Filter out news/newsletter emails (but not bank/payment senders that happen to use "news" subdomains)
  if (NEWS_PATTERN.test(subject)) return true;
  if (NEWS_SENDER_PATTERN.test(email.from)) {
    // Don't filter if sender is a known bank or payment service
    if (!BANK_SENDER_PATTERN.test(email.from) && !/phonepe|paytm|gpay|google pay|cred|bhim|amazonpay|razorpay/i.test(email.from)) {
      return true;
    }
  }

  return false;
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
  linkedin: { category: "software" },
  "linkedin premium": { category: "software" },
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
  zepto: { category: "groceries" },
  blinkit: { category: "groceries" },
  "swiggy instamart": { category: "groceries" },
  bigbasket: { category: "groceries" },
  dunzo: { category: "groceries" },
  jiomart: { category: "groceries" },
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

const PAYMENT_MODE_PATTERNS: [RegExp, string][] = [
  [/\b(UPI|UPI ref|UPI ID|UPI Ref No|UPI transaction|@ybl|@oksbi|@okaxis|@okicici|@paytm|@upi)\b/i, "upi"],
  [/\b(credit card|visa card|mastercard|rupay credit|cc ending|credit card ending)\b/i, "credit_card"],
  [/\b(debit card|debit card ending|dc ending|rupay debit|atm card)\b/i, "debit_card"],
  [/\b(net banking|internet banking|NEFT|RTGS|IMPS)\b/i, "net_banking"],
  [/\b(wallet|paytm wallet|phonepe wallet|amazon pay balance)\b/i, "wallet"],
  [/\b(auto.?debit|standing instruction|SI mandate|e.?mandate|NACH|recurring debit|ECS)\b/i, "auto_debit"],
];

const PAYMENT_SOURCE_MAP: [RegExp, string][] = [
  [/hdfcbank|hdfc bank/i, "HDFC Bank"],
  [/icicibank|icici bank/i, "ICICI Bank"],
  [/\bsbi\b|state bank/i, "SBI"],
  [/axisbank|axis bank/i, "Axis Bank"],
  [/kotak/i, "Kotak Mahindra Bank"],
  [/yesbank|yes bank/i, "Yes Bank"],
  [/indusind/i, "IndusInd Bank"],
  [/idfc/i, "IDFC First Bank"],
  [/\brbl\b/i, "RBL Bank"],
  [/federalbank|federal bank/i, "Federal Bank"],
  [/bandhanbank|bandhan bank/i, "Bandhan Bank"],
  [/\bpnb\b|punjab national/i, "PNB"],
  [/canarabank|canara bank/i, "Canara Bank"],
  [/bobfinancial|bank of baroda/i, "Bank of Baroda"],
  [/google pay|gpay/i, "Google Pay"],
  [/phonepe/i, "PhonePe"],
  [/paytm/i, "Paytm"],
  [/\bcred\b/i, "CRED"],
  [/amazon pay/i, "Amazon Pay"],
  [/\bbhim\b/i, "BHIM"],
];

function detectPaymentMode(text: string): string | null {
  for (const [pattern, mode] of PAYMENT_MODE_PATTERNS) {
    if (pattern.test(text)) return mode;
  }
  return null;
}

function detectPaymentSource(text: string): string | null {
  for (const [pattern, source] of PAYMENT_SOURCE_MAP) {
    if (pattern.test(text)) return source;
  }
  return null;
}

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

  const paymentMode = detectPaymentMode(text) as ParsedReceipt["paymentMode"];
  const paymentSource = detectPaymentSource(text);

  return { merchant, amount, currency: detectedCurrency, isSubscription, billingCycle, category, paymentMode, paymentSource };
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

function extractJsonArray(text: string): string | null {
  const start = text.indexOf("[");
  if (start === -1) return null;

  let depth = 0;
  for (let i = start; i < text.length; i++) {
    if (text[i] === "[") depth++;
    else if (text[i] === "]") {
      depth--;
      if (depth === 0) return text.slice(start, i + 1);
    }
  }
  return null;
}

// --- Post-parse validation ---

const VALID_CATEGORIES = new Set([
  "streaming", "music", "gaming", "software", "cloud_storage", "productivity",
  "news_media", "fitness", "food_delivery", "groceries", "transportation", "shopping",
  "insurance", "utilities", "education", "finance", "health", "communication", "other",
]);

const VALID_BILLING_CYCLES = new Set(["monthly", "quarterly", "yearly", "weekly"]);
const VALID_PAYMENT_MODES = new Set(["upi", "credit_card", "debit_card", "net_banking", "wallet", "auto_debit", "other"]);

const SUSPICIOUS_NAMES = new Set([
  "unknown", "n/a", "na", "null", "none", "undefined", "merchant", "company",
  "store", "service", "the merchant", "the company",
]);

function validateParsedReceipt(
  parsed: { merchant?: string | null; amount?: number | null; currency?: string; isFinancial?: boolean; isSubscription?: boolean; billingCycle?: string | null; category?: string | null; paymentMode?: string | null; paymentSource?: string | null },
  email: EmailData
): { receipt: ParsedReceipt; isFinancial: boolean } {
  // Non-financial email — skip
  if (parsed.isFinancial === false) {
    return {
      receipt: { merchant: null, amount: null, currency: "INR", isSubscription: false, billingCycle: null, category: null, paymentMode: null, paymentSource: null },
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

  // Validate payment mode
  const paymentMode = parsed.paymentMode && VALID_PAYMENT_MODES.has(parsed.paymentMode)
    ? (parsed.paymentMode as ParsedReceipt["paymentMode"])
    : null;

  // Validate payment source (string or null, reject suspicious names)
  let paymentSource: string | null = parsed.paymentSource ?? null;
  if (paymentSource && SUSPICIOUS_NAMES.has(paymentSource.toLowerCase().trim())) {
    paymentSource = null;
  }

  return {
    receipt: {
      merchant,
      amount,
      currency,
      isSubscription: parsed.isSubscription === true,
      billingCycle,
      category,
      paymentMode,
      paymentSource,
    },
    isFinancial: true,
  };
}

// --- Cerebras AI parser (Llama 3.3 70B) ---

const RPM_LIMIT = 25; // Cerebras free tier: 30 RPM, keep 5 buffer
const RPM_WINDOW_MS = 60_000;
const MAX_RETRIES = 2; // fewer retries since we properly pace now
const CEREBRAS_MODELS: string[] = (
  process.env.CEREBRAS_MODELS ||
  process.env.CEREBRAS_MODEL ||
  "llama-3.3-70b"
).split(",").map((m) => m.trim()).filter(Boolean);

let currentModelIndex = 0;
const exhaustedModels = new Set<string>();

function getCurrentModel(): string | null {
  // Find first non-exhausted model starting from currentModelIndex
  for (let i = 0; i < CEREBRAS_MODELS.length; i++) {
    const idx = (currentModelIndex + i) % CEREBRAS_MODELS.length;
    if (!exhaustedModels.has(CEREBRAS_MODELS[idx])) {
      currentModelIndex = idx;
      return CEREBRAS_MODELS[idx];
    }
  }
  return null; // all models exhausted
}

function markModelExhausted(model: string): void {
  exhaustedModels.add(model);
  console.log(`[Cerebras] Model "${model}" exhausted. Remaining: ${
    CEREBRAS_MODELS.filter((m) => !exhaustedModels.has(m)).join(", ") || "none"
  }`);
}

// Sliding window of call timestamps
const callTimestamps: number[] = [];

function getRpmUsed(): number {
  const cutoff = Date.now() - RPM_WINDOW_MS;
  // Remove expired entries
  while (callTimestamps.length > 0 && callTimestamps[0] < cutoff) {
    callTimestamps.shift();
  }
  return callTimestamps.length;
}

/** Wait until the sliding window has room for another call */
async function waitForRpmSlot(): Promise<void> {
  while (true) {
    const cutoff = Date.now() - RPM_WINDOW_MS;
    while (callTimestamps.length > 0 && callTimestamps[0] < cutoff) {
      callTimestamps.shift();
    }

    if (callTimestamps.length < RPM_LIMIT) {
      return; // slot available
    }

    // Wait until the oldest call expires out of the window
    const waitMs = callTimestamps[0] - cutoff + 1000; // +1s buffer
    await new Promise((r) => setTimeout(r, waitMs));
  }
}

function recordCall(): void {
  callTimestamps.push(Date.now());
}

const FETCH_TIMEOUT_MS = 30_000; // 30s per API call

async function rateLimitedFetch(url: string, options: RequestInit): Promise<Response> {
  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    // Wait for an RPM slot before every attempt (including retries)
    await waitForRpmSlot();
    recordCall();

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

    let res: Response;
    try {
      console.log(`[Cerebras] Attempt ${attempt + 1}/${MAX_RETRIES + 1} — sending request...`);
      res = await fetch(url, { ...options, signal: controller.signal });
      console.log(`[Cerebras] Response: HTTP ${res.status}`);
    } catch (err) {
      clearTimeout(timeout);
      const isTimeout = err instanceof Error && err.name === "AbortError";
      console.log(`[Cerebras] Attempt ${attempt + 1} failed: ${isTimeout ? "TIMEOUT (30s)" : err instanceof Error ? err.message : err}`);
      if (attempt < MAX_RETRIES) {
        continue;
      }
      throw err;
    } finally {
      clearTimeout(timeout);
    }

    // On 429: wait for the window to clear, then retry
    if (res.status === 429 && attempt < MAX_RETRIES) {
      // Respect Retry-After header if present, but cap at 120s
      const retryAfter = res.headers.get("Retry-After") || res.headers.get("retry-after");
      if (retryAfter) {
        const seconds = parseInt(retryAfter, 10);
        if (!isNaN(seconds) && seconds > 120) {
          // Daily/hourly limit hit — don't wait, fail fast to trigger model rotation
          console.log(`[Cerebras] 429 — Retry-After: ${seconds}s (daily limit), failing immediately`);
          throw new DailyLimitError(`Daily rate limit: Retry-After ${seconds}s exceeds cap`);
        }
        if (!isNaN(seconds) && seconds > 0) {
          console.log(`[Cerebras] 429 — Retry-After: ${seconds}s, waiting...`);
          await new Promise((r) => setTimeout(r, seconds * 1000 + 1000));
          continue;
        }
      }
      console.log(`[Cerebras] 429 — no Retry-After header, waiting ${RPM_WINDOW_MS}ms...`);
      // Otherwise wait for the full window to clear
      await new Promise((r) => setTimeout(r, RPM_WINDOW_MS));
      // Clear all timestamps so we start fresh
      callTimestamps.length = 0;
      continue;
    }

    // On other retryable errors (500, 502, 503): brief backoff
    if ((res.status === 500 || res.status === 502 || res.status === 503) && attempt < MAX_RETRIES) {
      console.log(`[Cerebras] HTTP ${res.status} — retrying in ${3000 * (attempt + 1)}ms...`);
      await new Promise((r) => setTimeout(r, 3000 * (attempt + 1)));
      continue;
    }

    if (res.status === 429) {
      throw new RateLimitError("Rate limit exceeded after all retries");
    }

    return res;
  }

  // Should never reach here
  return fetch(url, options);
}

/** Exported for logging: how many calls used in current window */
export function getCerebrasRpmUsed(): number {
  return getRpmUsed();
}

export async function parseReceiptAI(
  email: EmailData,
  logger?: SyncLogger,
): Promise<AIParseResult> {
  const apiKey = process.env.CEREBRAS_API_KEY;
  if (!apiKey) {
    logger?.ui("  [error] No CEREBRAS_API_KEY set");
    return { status: "error" };
  }

  const bodyText = (email.body || email.snippet).slice(0, MAX_BODY_LENGTH);

  const systemPrompt = `You are a strict financial email parser. Your job is to identify ONLY emails that confirm a COMPLETED payment, charge, or debit — money that has ALREADY left the user's account.

Return ONLY valid JSON with these keys:
- isFinancial: boolean (true ONLY if this email CONFIRMS that money was actually charged, debited, or paid — NOT offers, ads, or product listings with prices)
- merchant: string | null (clean company/service name)
- amount: number | null (the exact amount charged/debited/paid)
- currency: string (3-letter ISO code like "INR", "USD")
- isSubscription: boolean (true only if clearly a recurring subscription/membership/plan)
- billingCycle: "monthly" | "quarterly" | "yearly" | "weekly" | null
- category: one of "streaming", "music", "gaming", "software", "cloud_storage", "productivity", "news_media", "fitness", "food_delivery", "groceries", "transportation", "shopping", "insurance", "utilities", "education", "finance", "health", "communication", "other" | null
- paymentMode: "upi" | "credit_card" | "debit_card" | "net_banking" | "wallet" | "auto_debit" | "other" | null
- paymentSource: string | null (the bank, card, or app used — e.g. "HDFC Bank", "Google Pay", "ICICI Credit Card ending 4523")

CRITICAL RULES — follow these exactly:
1. ONLY extract data that is EXPLICITLY stated in the email text. NEVER guess or infer amounts, merchant names, or other fields.
2. If the amount is not clearly stated as a number in the email, set amount to null.
3. If the merchant/company name is not clearly identifiable, set merchant to null.
4. If ANY field is uncertain, use null. Do NOT fabricate data.
5. isFinancial = true ONLY when the email confirms a completed transaction. Look for confirmation language like: "debited", "charged", "payment successful", "payment received", "transaction successful", "paid", "auto-renewed", "billed", "invoice for payment made", "money sent", "money transferred", "sent ₹", "you sent", "you paid", "UPI transaction", "transferred to", "received from", "order confirmed" (when an amount is charged).
6. isFinancial = false for ALL of these — even if they mention prices or amounts:
   - Product advertisements, deals, offers, discounts ("% off", "starting at ₹X", "shop now", "buy now", "deal of the day")
   - Cashback/rewards earned notifications ("you earned", "cashback credited", "reward points")
   - Price alerts, price drops, wishlisted item notifications
   - Marketing/promotional emails, newsletters, product recommendations
   - OTP/verification codes, password resets, login alerts
   - Shipping/delivery tracking updates (unless they also confirm payment)
   - Account notifications, social media alerts
   - Cart abandonment reminders ("you left items in your cart")
   - Free trial activations with no charge
   - Pre-order confirmations with no payment yet charged
7. For bank emails (HDFC, ICICI, SBI, Axis, Kotak, etc.) about debits/transactions, extract the ACTUAL merchant/payee, NOT the bank name.
8. For credit card statements/bills, set merchant to the card provider (e.g. "HDFC Credit Card"), category to "finance".
9. Only set isSubscription to true if the email explicitly mentions subscription, renewal, recurring, membership, or plan.
10. ALWAYS try to detect paymentMode. Look for UPI references (@ybl, @oksbi, @okaxis, @paytm, "UPI", "UPI ref"), credit/debit card mentions, net banking (NEFT/RTGS/IMPS), wallet, or auto-debit/NACH/ECS/mandate. Set: "upi", "credit_card", "debit_card", "net_banking", "wallet", "auto_debit", or "other". Null only if truly no clue.
11. ALWAYS try to detect paymentSource — the bank, card, or app used. Examples: "HDFC Bank", "Google Pay", "ICICI Credit Card ending 4523", "PhonePe", "Paytm", "SBI". Extract from sender address, email body, or any mention of the financial institution. Null only if truly not mentioned.
12. When in doubt about isFinancial, set to false. It is better to miss a transaction than to incorrectly flag an advertisement as a payment.`;

  const userPrompt = `Subject: ${email.subject}
From: ${email.from}
Body:
${bodyText}`;

  logger?.geminiInput("Single", { subjects: [email.subject], bodyLengths: [bodyText.length] });
  logger?.ui(`Cerebras single: "${email.subject.slice(0, 60)}"`);

  const messages = [
    { role: "system", content: systemPrompt },
    { role: "user", content: userPrompt },
  ];

  const attemptWithModel = async (model: string): Promise<AIParseResult> => {
    const res = await rateLimitedFetch(
      "https://api.cerebras.ai/v1/chat/completions",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          messages,
          temperature: 0,
          max_tokens: 512,
        }),
      }
    );

    if (!res.ok) {
      logger?.geminiError("Single", `HTTP ${res.status} (model: ${model})`);
      return { status: "error" };
    }

    const data = await res.json();
    const text = data?.choices?.[0]?.message?.content ?? "";
    logger?.geminiOutput("Single", text, null);

    const jsonStr = extractJsonObject(text);
    if (!jsonStr) {
      logger?.geminiError("Single", "No JSON found in response");
      return { status: "error" };
    }

    const parsed = JSON.parse(jsonStr);
    logger?.geminiOutput("Single (parsed)", "", parsed);

    const validated = validateParsedReceipt(parsed, email);
    const summary = validated.isFinancial
      ? `${validated.receipt.merchant ?? "?"} ${validated.receipt.amount ?? "?"} ${validated.receipt.currency}`
      : "non-financial";
    logger?.ui(`  -> ${summary} (model: ${model})`);
    return { status: "success", ...validated };
  };

  while (true) {
    const model = getCurrentModel();
    if (!model) {
      logger?.ui("  All models exhausted, falling back to regex");
      return { status: "rate_limited" };
    }
    try {
      logger?.ui(`  Calling Cerebras (single, model: ${model})...`);
      return await attemptWithModel(model);
    } catch (err) {
      if (err instanceof DailyLimitError) {
        markModelExhausted(model);
        logger?.ui(`  Model "${model}" daily limit hit, trying next...`);
        continue; // try next model
      }
      if (err instanceof RateLimitError) {
        logger?.geminiError("Single", `Rate limited: "${email.subject.slice(0, 60)}"`);
        return { status: "rate_limited" };
      }
      const isTimeout = err instanceof Error && err.name === "AbortError";
      logger?.geminiError("Single", isTimeout ? "Request timed out (30s)" : `${err}`);
      return { status: "error" };
    }
  }
}

// --- Batch Cerebras AI parser ---

export async function parseReceiptBatchAI(
  emails: EmailData[],
  logger?: SyncLogger,
): Promise<AIParseResult[]> {
  const apiKey = process.env.CEREBRAS_API_KEY;
  if (!apiKey) {
    console.log("[Cerebras] No CEREBRAS_API_KEY set, returning errors");
    logger?.ui("  [error] No CEREBRAS_API_KEY set");
    return emails.map(() => ({ status: "error" as const }));
  }

  const emailBlocks = emails.map((email, idx) => {
    const bodyText = (email.body || email.snippet).slice(0, MAX_BODY_LENGTH);
    return `--- EMAIL ${idx + 1} ---
Subject: ${email.subject}
From: ${email.from}
Body:
${bodyText}`;
  }).join("\n\n");

  const systemPrompt = `You are a strict financial email parser. Your job is to identify ONLY emails that confirm a COMPLETED payment, charge, or debit — money that has ALREADY left the user's account.

Return ONLY a valid JSON array of objects, one per email, in the SAME ORDER. Each object must have these keys:
- isFinancial: boolean (true ONLY if this email CONFIRMS that money was actually charged, debited, or paid — NOT offers, ads, or product listings with prices)
- merchant: string | null (clean company/service name)
- amount: number | null (the exact amount charged/debited/paid)
- currency: string (3-letter ISO code like "INR", "USD")
- isSubscription: boolean (true only if clearly a recurring subscription/membership/plan)
- billingCycle: "monthly" | "quarterly" | "yearly" | "weekly" | null
- category: one of "streaming", "music", "gaming", "software", "cloud_storage", "productivity", "news_media", "fitness", "food_delivery", "groceries", "transportation", "shopping", "insurance", "utilities", "education", "finance", "health", "communication", "other" | null
- paymentMode: "upi" | "credit_card" | "debit_card" | "net_banking" | "wallet" | "auto_debit" | "other" | null
- paymentSource: string | null (the bank, card, or app used — e.g. "HDFC Bank", "Google Pay", "ICICI Credit Card ending 4523")

CRITICAL RULES — follow these exactly:
1. ONLY extract data that is EXPLICITLY stated in the email text. NEVER guess or infer amounts, merchant names, or other fields.
2. If the amount is not clearly stated as a number in the email, set amount to null.
3. If the merchant/company name is not clearly identifiable, set merchant to null.
4. If ANY field is uncertain, use null. Do NOT fabricate data.
5. isFinancial = true ONLY when the email confirms a completed transaction. Look for confirmation language like: "debited", "charged", "payment successful", "payment received", "transaction successful", "paid", "auto-renewed", "billed", "invoice for payment made", "money sent", "money transferred", "sent ₹", "you sent", "you paid", "UPI transaction", "transferred to", "received from", "order confirmed" (when an amount is charged).
6. isFinancial = false for ALL of these — even if they mention prices or amounts:
   - Product advertisements, deals, offers, discounts ("% off", "starting at ₹X", "shop now", "buy now", "deal of the day")
   - Cashback/rewards earned notifications ("you earned", "cashback credited", "reward points")
   - Price alerts, price drops, wishlisted item notifications
   - Marketing/promotional emails, newsletters, product recommendations
   - OTP/verification codes, password resets, login alerts
   - Shipping/delivery tracking updates (unless they also confirm payment)
   - Account notifications, social media alerts
   - Cart abandonment reminders ("you left items in your cart")
   - Free trial activations with no charge
   - Pre-order confirmations with no payment yet charged
7. For bank emails (HDFC, ICICI, SBI, Axis, Kotak, etc.) about debits/transactions, extract the ACTUAL merchant/payee, NOT the bank name.
8. For credit card statements/bills, set merchant to the card provider (e.g. "HDFC Credit Card"), category to "finance".
9. Only set isSubscription to true if the email explicitly mentions subscription, renewal, recurring, membership, or plan.
10. ALWAYS try to detect paymentMode. Look for UPI references (@ybl, @oksbi, @okaxis, @paytm, "UPI", "UPI ref"), credit/debit card mentions, net banking (NEFT/RTGS/IMPS), wallet, or auto-debit/NACH/ECS/mandate. Set: "upi", "credit_card", "debit_card", "net_banking", "wallet", "auto_debit", or "other". Null only if truly no clue.
11. ALWAYS try to detect paymentSource — the bank, card, or app used. Examples: "HDFC Bank", "Google Pay", "ICICI Credit Card ending 4523", "PhonePe", "Paytm", "SBI". Extract from sender address, email body, or any mention of the financial institution. Null only if truly not mentioned.
12. When in doubt about isFinancial, set to false. It is better to miss a transaction than to incorrectly flag an advertisement as a payment.`;

  const userPrompt = `Analyze these ${emails.length} emails. Return EXACTLY ${emails.length} objects in the JSON array, one per email, in the same order.

${emailBlocks}`;

  const subjects = emails.map((e) => e.subject.slice(0, 60));
  const bodyLengths = emails.map((e) => (e.body || e.snippet).slice(0, MAX_BODY_LENGTH).length);
  logger?.geminiInput("Batch", { subjects, bodyLengths });
  logger?.ui(`Cerebras batch (${emails.length}): ${subjects.map((s) => `"${s}"`).join(", ")}`);

  const messages = [
    { role: "system", content: systemPrompt },
    { role: "user", content: userPrompt },
  ];

  const attemptBatchWithModel = async (model: string): Promise<AIParseResult[]> => {
    logger?.ui(`  Calling Cerebras (batch ${emails.length}, model: ${model})...`);
    const res = await rateLimitedFetch(
      "https://api.cerebras.ai/v1/chat/completions",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          messages,
          temperature: 0,
          max_tokens: 4096,
        }),
      }
    );

    if (!res.ok) {
      logger?.geminiError("Batch", `HTTP ${res.status} (model: ${model})`);
      return emails.map(() => ({ status: "error" as const }));
    }

    const data = await res.json();
    const text = data?.choices?.[0]?.message?.content ?? "";
    logger?.geminiOutput("Batch (raw)", text, null);

    const jsonStr = extractJsonArray(text);
    if (!jsonStr) {
      logger?.geminiError("Batch", "No JSON array found in response");
      return emails.map(() => ({ status: "error" as const }));
    }

    const parsedArray = JSON.parse(jsonStr);
    if (!Array.isArray(parsedArray) || parsedArray.length !== emails.length) {
      logger?.geminiError("Batch", `Expected ${emails.length} results, got ${Array.isArray(parsedArray) ? parsedArray.length : "non-array"}`);
      return emails.map(() => ({ status: "error" as const }));
    }

    logger?.geminiOutput("Batch (parsed)", "", parsedArray);

    const results = parsedArray.map((parsed, idx) => {
      try {
        const validated = validateParsedReceipt(parsed, emails[idx]);
        return { status: "success" as const, ...validated };
      } catch (err) {
        logger?.ui(`  [validate-error] Email ${idx + 1} "${emails[idx].subject.slice(0, 40)}": ${err instanceof Error ? err.message : err}`);
        return { status: "error" as const };
      }
    });

    // Summarize batch results for UI
    const financial = results.filter((r) => r.status === "success" && r.isFinancial).length;
    const nonFinancial = results.filter((r) => r.status === "success" && !r.isFinancial).length;
    const errors = results.filter((r) => r.status === "error").length;
    logger?.ui(`  -> ${financial} financial, ${nonFinancial} non-financial, ${errors} errors (model: ${model})`);

    return results;
  };

  while (true) {
    const model = getCurrentModel();
    if (!model) {
      logger?.ui("  All models exhausted, falling back to regex");
      return emails.map(() => ({ status: "rate_limited" as const }));
    }
    try {
      return await attemptBatchWithModel(model);
    } catch (err) {
      if (err instanceof DailyLimitError) {
        markModelExhausted(model);
        logger?.ui(`  Model "${model}" daily limit hit, trying next...`);
        continue; // try next model
      }
      if (err instanceof RateLimitError) {
        logger?.geminiError("Batch", "Rate limited");
        return emails.map(() => ({ status: "rate_limited" as const }));
      }
      const isTimeout = err instanceof Error && err.name === "AbortError";
      logger?.geminiError("Batch", isTimeout ? "Request timed out (30s)" : `${err}`);
      return emails.map(() => ({ status: "error" as const }));
    }
  }
}

// --- Main entry point ---

export async function parseReceipt(email: EmailData): Promise<ParseResult> {
  const regexResult = parseReceiptRegex(email);

  const aiResult = await parseReceiptAI(email);

  if (aiResult.status === "rate_limited") {
    console.log("[Gemini] Rate limited, flagging for retry:", email.subject);
    return { parsed: regexResult, isFinancial: true, rateLimited: true };
  }

  if (aiResult.status === "success") {
    if (!aiResult.isFinancial) {
      console.log("[Gemini] Non-financial email, skipping:", email.subject);
      return { parsed: aiResult.receipt, isFinancial: false };
    }

    const merged: ParsedReceipt = {
      merchant: aiResult.receipt.merchant ?? regexResult.merchant,
      amount: aiResult.receipt.amount ?? regexResult.amount,
      currency: aiResult.receipt.currency ?? regexResult.currency,
      isSubscription: aiResult.receipt.isSubscription,
      billingCycle: aiResult.receipt.isSubscription ? (aiResult.receipt.billingCycle ?? regexResult.billingCycle) : null,
      category: aiResult.receipt.category ?? regexResult.category,
      paymentMode: aiResult.receipt.paymentMode ?? regexResult.paymentMode,
      paymentSource: aiResult.receipt.paymentSource ?? regexResult.paymentSource,
    };
    console.log("[Gemini] Merged result:", { regex: regexResult, ai: aiResult.receipt, merged });
    return { parsed: merged, isFinancial: true };
  }

  console.log("[Gemini] AI failed, using regex only:", regexResult);
  return { parsed: regexResult, isFinancial: true };
}
