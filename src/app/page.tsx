"use client";

import { useRef, useEffect, useState, type ReactNode } from "react";
import { motion, useInView, AnimatePresence } from "framer-motion";
import Link from "next/link";
import {
  BarChart3,
  Receipt,
  CreditCard,
  Bot,
  Bell,
  DollarSign,
  ArrowDown,
  Mail,
  Linkedin,
  Sparkles,
  Lock,
  Hand,
  ChevronDown,
} from "lucide-react";
import { SiNetflix, SiUbereats, SiAmazon, SiSpotify, SiOpenai } from "react-icons/si";
import { FinTrackLogo } from "@/components/ui/fintrack-logo";
import { SpendingChart } from "@/components/dashboard/spending-chart";
import { CategoryBreakdown } from "@/components/analytics/category-breakdown";
import { MonthlyComparison } from "@/components/analytics/monthly-comparison";

/* ─────────── dummy data ─────────── */

const spendingData = [
  { month: "Sep", amount: 2150 },
  { month: "Oct", amount: 1890 },
  { month: "Nov", amount: 2430 },
  { month: "Dec", amount: 3100 },
  { month: "Jan", amount: 2650 },
  { month: "Feb", amount: 2847 },
];

const categoryData = [
  { category: "streaming", amount: 450 },
  { category: "food_delivery", amount: 680 },
  { category: "shopping", amount: 520 },
  { category: "software", amount: 340 },
  { category: "transportation", amount: 290 },
  { category: "utilities", amount: 180 },
];

const comparisonData = [
  { month: "Sep", subscription: 850, one_time: 1300 },
  { month: "Oct", subscription: 870, one_time: 1020 },
  { month: "Nov", subscription: 890, one_time: 1540 },
  { month: "Dec", subscription: 920, one_time: 2180 },
  { month: "Jan", subscription: 940, one_time: 1710 },
  { month: "Feb", subscription: 960, one_time: 1887 },
];

const transactions = [
  { merchant: "Netflix", amount: "$15.99", category: "Streaming" },
  { merchant: "Uber Eats", amount: "$34.50", category: "Food Delivery" },
  { merchant: "Amazon", amount: "$89.99", category: "Shopping" },
  { merchant: "Spotify", amount: "$10.99", category: "Music" },
  { merchant: "ChatGPT Plus", amount: "$20.00", category: "Software" },
];

const chatMessages = [
  { role: "user" as const, text: "where's all my money going?" },
  { role: "ai" as const, text: "well, 40% is food delivery. you ordered Uber Eats 12 times this month. twelve." },
  { role: "user" as const, text: "any subscriptions I forgot about?" },
  { role: "ai" as const, text: "you're still paying for Hulu. you haven't opened it since 2024. that's $95 down the drain." },
];

const emailDetections = [
  { from: "Netflix", subject: "Your receipt for February 2026", amount: "$15.99", detected: "Subscription renewed" },
  { from: "Spotify", subject: "Payment confirmation", amount: "$10.99", detected: "Monthly subscription" },
  { from: "Adobe", subject: "Invoice #38291", amount: "$54.99", detected: "Annual plan (monthly)" },
];

const alerts = [
  { name: "Netflix", days: "3 days", amount: "$15.99", accent: "border-l-blue-500" },
  { name: "Spotify", days: "tomorrow", amount: "$10.99", accent: "border-l-emerald" },
  { name: "Adobe CC", days: "next week", amount: "$54.99", accent: "border-l-purple" },
];

const floatingIcons = [
  { Icon: DollarSign, x: "8%", y: "18%", dur: 4 },
  { Icon: Receipt, x: "87%", y: "12%", dur: 3.5 },
  { Icon: CreditCard, x: "80%", y: "72%", dur: 4.5 },
  { Icon: BarChart3, x: "10%", y: "78%", dur: 3.8 },
  { Icon: Bot, x: "50%", y: "82%", dur: 3.2 },
  { Icon: Bell, x: "93%", y: "42%", dur: 4.2 },
  { Icon: Mail, x: "4%", y: "48%", dur: 3.6 },
];

/* ─────────── counter ─────────── */

function Counter({
  to,
  duration = 2,
  prefix = "",
  suffix = "",
  decimals = 0,
}: {
  to: number;
  duration?: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (!inView) return;
    const t0 = performance.now();
    let raf: number;
    const step = (now: number) => {
      const p = Math.min((now - t0) / (duration * 1000), 1);
      setValue((1 - Math.pow(1 - p, 3)) * to); // ease-out cubic
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [inView, to, duration]);

  const display =
    decimals > 0
      ? `${prefix}${value.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}${suffix}`
      : `${prefix}${Math.round(value).toLocaleString()}${suffix}`;

  return <span ref={ref}>{display}</span>;
}

/* ─────────── merchant logos ─────────── */

const merchantLogos: Record<string, { icon: ReactNode; bg: string; rounded?: string }> = {
  Netflix:        { icon: <SiNetflix className="w-4 h-4 text-white" />,  bg: "bg-[#E50914]" },
  "Uber Eats":    { icon: <SiUbereats className="w-4 h-4 text-white" />, bg: "bg-[#06C167]" },
  Amazon:         { icon: <SiAmazon className="w-4 h-4 text-white" />,  bg: "bg-[#232F3E]" },
  Spotify:        { icon: <SiSpotify className="w-4 h-4 text-white" />, bg: "bg-[#1DB954]", rounded: "rounded-full" },
  "ChatGPT Plus": { icon: <SiOpenai className="w-4 h-4 text-white" />,  bg: "bg-[#10A37F]" },
};

function MerchantLogo({ name }: { name: string }) {
  const logo = merchantLogos[name];
  if (!logo) {
    return (
      <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
        <span className="text-primary text-xs font-bold">{name[0]}</span>
      </div>
    );
  }
  return (
    <div className={`w-9 h-9 ${logo.rounded ?? "rounded-lg"} ${logo.bg} flex items-center justify-center shrink-0`}>
      {logo.icon}
    </div>
  );
}

/* ─────────── scroll section ─────────── */

function Section({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 50 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.7, ease: "easeOut" }}
      className={`px-4 sm:px-6 ${className}`}
    >
      {children}
    </motion.section>
  );
}

/* ═══════════ PAGE ═══════════ */

export default function LandingPage() {
  const [whyOpen, setWhyOpen] = useState(false);

  return (
    <div className="min-h-screen bg-background overflow-x-hidden">
      {/* ── sticky nav ── */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-md border-b border-border/50">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FinTrackLogo size={36} />
            <span className="font-bold text-foreground">FinTrack</span>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/sign-in"
              className="text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              login
            </Link>
            <Link
              href="/sign-up"
              className="text-sm bg-primary text-primary-foreground px-4 py-1.5 rounded-lg font-medium hover:bg-primary/90 transition-colors"
            >
              sign up
            </Link>
          </div>
        </div>
      </nav>

      {/* ══════ HERO ══════ */}
      <section className="relative min-h-screen flex items-center justify-center overflow-hidden pt-14">
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 w-[600px] h-[600px] bg-primary/10 rounded-full blur-[120px] pointer-events-none" />

        {floatingIcons.map(({ Icon, x, y, dur }, i) => (
          <motion.div
            key={i}
            className="absolute text-primary/15 pointer-events-none hidden sm:block"
            style={{ left: x, top: y }}
            animate={{ y: [-14, 14, -14] }}
            transition={{ repeat: Infinity, duration: dur, ease: "easeInOut" }}
          >
            <Icon className="w-8 h-8" />
          </motion.div>
        ))}

        <div className="relative z-10 text-center max-w-2xl mx-auto px-4 space-y-8">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6 }}
            className="space-y-4"
          >
            <div className="flex items-center justify-center gap-2">
              <Hand className="w-8 h-8 text-amber" />
              <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold text-foreground leading-tight">
                oh hey, you found this
              </h1>
            </div>
            <p className="text-lg sm:text-xl text-muted-foreground max-w-md mx-auto">
              well this is awkward.
            </p>
          </motion.div>

          {/* Welcome blurb */}
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15, duration: 0.5 }}
            className="text-sm text-muted-foreground"
          >
            welcome to <span className="text-foreground font-medium">FinTrack</span> — your money, tracked.
            <br />
            we all know about that daily ₹18 transaction 💨
          </motion.p>

          {/* Invite-only card */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3, duration: 0.6 }}
            className="glass-card p-6 max-w-lg mx-auto space-y-3 text-left"
          >
            <div className="flex items-center justify-center gap-2 text-primary">
              <Lock className="w-5 h-5" />
              <span className="font-semibold text-lg">invite only</span>
            </div>
            <p className="text-muted-foreground leading-relaxed text-center">
              this app is an exclusive club... of like 3 people.
              <br />
              it&apos;s not you, it&apos;s me. okay it&apos;s a little bit you.
              <br />
              but mostly it&apos;s just not ready yet.
            </p>

            <button
              onClick={() => setWhyOpen(!whyOpen)}
              className="flex items-center justify-center gap-1.5 mx-auto text-sm text-primary hover:text-primary/80 transition-colors cursor-pointer pt-1"
            >
              <span className="font-medium">why tho?</span>
              <motion.div
                animate={{ rotate: whyOpen ? 180 : 0 }}
                transition={{ duration: 0.2 }}
              >
                <ChevronDown className="w-4 h-4" />
              </motion.div>
            </button>

            <AnimatePresence>
              {whyOpen && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.3, ease: "easeInOut" }}
                  className="overflow-hidden"
                >
                  <div className="pt-3 border-t border-primary/10 space-y-3 text-sm text-muted-foreground leading-relaxed">
                    <p>
                      <span className="text-foreground font-medium">good news:</span>{" "}
                      you can still sign up and track your transactions manually.
                      add expenses, categorize stuff, feel organized. it&apos;s great.
                    </p>
                    <p>
                      <span className="text-foreground font-medium">the invite-only part?</span>{" "}
                      that&apos;s for the Gmail integration — where we automatically scan
                      your inbox for subscriptions and transactions. fancy AI stuff.
                    </p>
                    <p>
                      we&apos;re still teaching the AI not to flag your grandma&apos;s birthday
                      emails as &quot;recurring expenses,&quot; so... give us a sec.
                    </p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>

          {/* Contact for invite */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5, duration: 0.6 }}
            className="flex flex-col items-center gap-3"
          >
            <p className="text-sm text-muted-foreground">want in? bug me here:</p>
            <div className="flex flex-col sm:flex-row items-center gap-3">
              <a
                href="https://www.linkedin.com/in/pratham-sinha-89105a294/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 bg-primary text-primary-foreground px-5 py-2.5 rounded-lg font-semibold hover:bg-primary/90 transition-all glow-blue text-sm"
              >
                <Linkedin className="w-4 h-4" />
                message me on LinkedIn
              </a>
              <a
                href="mailto:prathamsinha993@gmail.com?subject=FinTrack%20Invite%20Request"
                className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors border border-border/50 px-5 py-2.5 rounded-lg"
              >
                <Mail className="w-4 h-4" />
                or drop me an email
              </a>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.8, duration: 0.6 }}
          >
            <motion.div
              animate={{ y: [0, 8, 0] }}
              transition={{ repeat: Infinity, duration: 1.5, ease: "easeInOut" }}
            >
              <ArrowDown className="w-5 h-5 text-muted-foreground mx-auto" />
            </motion.div>
            <p className="text-xs text-muted-foreground mt-2">
              scroll to see what this thing actually does
            </p>
          </motion.div>
        </div>
      </section>

      {/* ── scrollable sections ── */}
      <div className="max-w-5xl mx-auto space-y-32 pb-32">
        {/* ══════ THE NUMBERS ══════ */}
        <Section>
          <div className="text-center mb-12">
            <h2 className="text-2xl sm:text-3xl font-bold text-foreground">
              the numbers
            </h2>
            <p className="text-muted-foreground mt-2">
              imagine these but with your actual spending. terrifying.
            </p>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: "tracked this month", to: 2847, prefix: "$", decimals: 0, color: "text-blue-400" },
              { label: "transactions logged", to: 23, decimals: 0, color: "text-emerald" },
              { label: "avg per transaction", to: 123.8, prefix: "$", decimals: 2, color: "text-purple" },
              { label: "less than last month", to: 12.3, suffix: "%", decimals: 1, color: "text-emerald" },
            ].map((m, i) => (
              <motion.div
                key={m.label}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1, duration: 0.5 }}
                className="glass-card p-6 text-center"
              >
                <p className={`text-3xl sm:text-4xl font-bold font-mono ${m.color}`}>
                  <Counter
                    to={m.to}
                    prefix={m.prefix}
                    suffix={m.suffix}
                    decimals={m.decimals}
                  />
                </p>
                <p className="text-sm text-muted-foreground mt-2">{m.label}</p>
              </motion.div>
            ))}
          </div>
        </Section>

        {/* ══════ TRACK EVERY PENNY ══════ */}
        <Section>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-foreground">
                track every penny
              </h2>
              <p className="text-muted-foreground mt-3 leading-relaxed">
                add transactions manually. categorize them. pretend you&apos;re
                the kind of person who has a spreadsheet for everything.
                <br />
                <br />
                no invite needed, no catch, no &quot;premium tier.&quot;
                just you and your questionable spending habits.
              </p>
              <div className="mt-4 inline-flex items-center gap-2 bg-emerald/10 border border-emerald/20 text-emerald text-sm font-medium px-3 py-1.5 rounded-full">
                <Sparkles className="w-3.5 h-3.5" />
                available to everyone
              </div>
            </div>
            <div className="glass-card p-4 space-y-1">
              {transactions.map((t, i) => (
                <motion.div
                  key={t.merchant}
                  initial={{ opacity: 0, x: 40 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.12, duration: 0.4 }}
                  className="flex items-center gap-3 px-3 py-3 rounded-lg hover:bg-muted/30 transition-colors"
                >
                  <MerchantLogo name={t.merchant} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground">
                      {t.merchant}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {t.category}
                    </p>
                  </div>
                  <span className="text-sm font-mono font-medium text-foreground">
                    -{t.amount}
                  </span>
                </motion.div>
              ))}
            </div>
          </div>
        </Section>

        {/* ══════ CHARTS THAT SLAP ══════ */}
        <Section>
          <div className="text-center mb-12">
            <h2 className="text-2xl sm:text-3xl font-bold text-foreground">
              charts that actually slap
            </h2>
            <p className="text-muted-foreground mt-2">
              pretty visuals for ugly spending habits. you&apos;re welcome.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
              className="glass-card p-6"
            >
              <h3 className="text-lg font-semibold text-foreground mb-4">
                Spending Trends
              </h3>
              <SpendingChart data={spendingData} currencySymbol="$" />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: 0.15 }}
              className="glass-card p-6"
            >
              <h3 className="text-lg font-semibold text-foreground mb-4">
                Category Breakdown
              </h3>
              <CategoryBreakdown data={categoryData} currencySymbol="$" />
            </motion.div>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="glass-card p-6 mt-6"
          >
            <h3 className="text-lg font-semibold text-foreground mb-4">
              Monthly Comparison
            </h3>
            <MonthlyComparison data={comparisonData} currencySymbol="$" />
          </motion.div>

          <p className="text-center text-sm text-muted-foreground mt-4">
            yes, these are real charts. no, that&apos;s not your real data. yet.
          </p>
        </Section>

        {/* ══════ AI CHAT ══════ */}
        <Section>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div className="order-2 lg:order-1">
              <div className="glass-card p-6 space-y-4 max-w-md mx-auto lg:mx-0">
                <div className="flex items-center gap-2 text-primary mb-2">
                  <Bot className="w-5 h-5" />
                  <span className="text-sm font-semibold">AI Agent</span>
                </div>
                {chatMessages.map((msg, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                    whileInView={{ opacity: 1, y: 0, scale: 1 }}
                    viewport={{ once: true }}
                    transition={{ delay: i * 0.35, duration: 0.4 }}
                    className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`max-w-[85%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${
                        msg.role === "user"
                          ? "bg-primary text-primary-foreground rounded-br-md"
                          : "bg-muted/50 text-foreground rounded-bl-md"
                      }`}
                    >
                      {msg.text}
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
            <div className="order-1 lg:order-2">
              <h2 className="text-2xl sm:text-3xl font-bold text-foreground">
                AI that (gently) roasts you
              </h2>
              <p className="text-muted-foreground mt-3 leading-relaxed">
                ask it anything about your finances. it&apos;ll analyze
                your spending, find forgotten subscriptions, and
                deliver the truth — wrapped in just enough sarcasm to
                keep things interesting.
                <br />
                <br />
                think of it as a financial therapist who also judges you.
              </p>
            </div>
          </div>
        </Section>

        {/* ══════ GMAIL MAGIC ══════ */}
        <Section>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div>
              <div className="flex items-center gap-3 mb-4 flex-wrap">
                <h2 className="text-2xl sm:text-3xl font-bold text-foreground">
                  gmail magic
                </h2>
                <span className="inline-flex items-center gap-1 bg-primary/15 border border-primary/25 text-primary text-xs font-medium px-2.5 py-1 rounded-full">
                  <Lock className="w-3 h-3" />
                  invite only
                </span>
              </div>
              <p className="text-muted-foreground leading-relaxed">
                connect your gmail and we automatically find every
                subscription and transaction hiding in your inbox.
                receipts, renewal notices, the works.
                <br />
                <br />
                it&apos;s gated because we&apos;re still teaching the AI not
                to flag your grandma&apos;s birthday emails as
                &quot;recurring expenses.&quot;
              </p>
            </div>
            <div className="space-y-3">
              {emailDetections.map((email, i) => (
                <motion.div
                  key={email.from}
                  initial={{ opacity: 0, x: -30, rotate: -1 }}
                  whileInView={{ opacity: 1, x: 0, rotate: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.15, duration: 0.5 }}
                  className="glass-card p-4 flex items-start gap-3"
                >
                  <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                    <Mail className="w-4 h-4 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-medium text-foreground">
                        {email.from}
                      </p>
                      <span className="text-sm font-mono font-medium text-primary shrink-0">
                        {email.amount}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground truncate">
                      {email.subject}
                    </p>
                    <p className="text-xs text-emerald mt-1">
                      &#8594; {email.detected}
                    </p>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </Section>

        {/* ══════ SMART ALERTS ══════ */}
        <Section>
          <div className="text-center mb-12">
            <h2 className="text-2xl sm:text-3xl font-bold text-foreground">
              never get blindsided by a renewal
            </h2>
            <p className="text-muted-foreground mt-2">
              we&apos;ll nudge you before your wallet gets surprised.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-3xl mx-auto">
            {alerts.map((a, i) => (
              <motion.div
                key={a.name}
                initial={{ opacity: 0, y: 30, rotateX: 20 }}
                whileInView={{ opacity: 1, y: 0, rotateX: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.15, duration: 0.5 }}
                className={`glass-card p-5 border-l-2 ${a.accent}`}
              >
                <div className="flex items-center gap-2 mb-2">
                  <Bell className="w-4 h-4 text-amber" />
                  <span className="text-xs text-amber font-medium">
                    renewing {a.days}
                  </span>
                </div>
                <p className="text-sm font-medium text-foreground">
                  {a.name}
                </p>
                <p className="text-lg font-mono font-bold text-foreground mt-1">
                  {a.amount}
                </p>
              </motion.div>
            ))}
          </div>
        </Section>

        {/* ══════ CTA ══════ */}
        <Section className="text-center">
          <div className="glass-card p-10 relative overflow-hidden max-w-2xl mx-auto">
            <div className="absolute inset-0 bg-primary/5 pointer-events-none" />
            <div className="relative z-10 space-y-4">
              <h2 className="text-2xl sm:text-3xl font-bold text-foreground">
                sold yet?
              </h2>
              <p className="text-muted-foreground max-w-md mx-auto">
                stop guessing where your money goes. start knowing.
                <br />
                (it&apos;s Uber Eats. it&apos;s always Uber Eats.)
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                <Link
                  href="/sign-up"
                  className="inline-flex items-center gap-2 bg-primary text-primary-foreground px-8 py-3 rounded-lg font-semibold hover:bg-primary/90 transition-all glow-blue text-lg"
                >
                  sign up free
                </Link>
                <a
                  href="https://www.linkedin.com/in/pratham-sinha-89105a294/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
                >
                  <Linkedin className="w-4 h-4" />
                  or bug me for an invite
                </a>
              </div>
            </div>
          </div>

          <p className="text-xs text-muted-foreground mt-8">
            &copy; 2026 FinTrack &middot; you scrolled all the way down.
            respect.
          </p>
        </Section>
      </div>
    </div>
  );
}
