import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Bot,
  Building2,
  Calculator,
  Check,
  FileSearch,
  Layers,
  Menu,
  Minus,
  PlugZap,
  Plus,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  UploadCloud,
  Workflow,
  X,
  Zap,
  Mail,
} from "lucide-react";
import { FaGithub, FaLinkedinIn, FaXTwitter } from "react-icons/fa6";

import { useAuth } from "../lib/auth";
import { cn } from "../lib/utils";
import heroStreaks from "../assets/hero-streaks.jpg";
import { BrandMark } from "../components/obsidian/BrandMark";
import { GlowButton } from "../components/obsidian/GlowButton";
import { SpotlightCard } from "../components/obsidian/SpotlightCard";
import { ScrollReveal, SectionHeader } from "../components/obsidian/ScrollReveal";
import { BottomEmberGlow, EnergyBackdrop } from "../components/obsidian/EnergyBackdrop";
import {
  AnalyticsPreview,
  CopilotPreview,
  ExtractionPreview,
  ReconciliationPreview,
} from "../components/obsidian/ShowcasePreviews";
import { RoiModal } from "../components/obsidian/RoiModal";

/* ------------------------------------------------------------------ */
/* Static Data                                                         */
/* ------------------------------------------------------------------ */
const NAV_LINKS = [
  { label: "Home", href: "#home" },
  { label: "Features", href: "#features" },
  { label: "How It Works", href: "#how-it-works" },
  { label: "Pricing", href: "#pricing" },
  { label: "Contact", href: "#contact" },
];

const STARTUP_LOGOS = [
  "NORTHSTAR",
  "LedgerFlow",
  "CRESTLINE",
  "Meridian",
  "KESTREL",
  "Halcyon Bio",
  "STRATOS",
  "VantaPay",
];

const VALUE_PROPS = [
  {
    icon: Target,
    title: "Predictable Outcomes",
    desc: "Deterministic validation rules paired with confidence-scored AI extraction keep every ledger entry audit-ready.",
  },
  {
    icon: Zap,
    title: "Fast Implementation",
    desc: "Go from raw PDFs and spreadsheets to a live, reconciled finance workspace in under ten minutes.",
  },
  {
    icon: Workflow,
    title: "Pre-Built Workflows",
    desc: "Ready-made pipelines for GST checks, duplicate invoice detection, vendor ledgers, and three-way matching.",
  },
  {
    icon: Layers,
    title: "Scalable Modules",
    desc: "Start with invoices and expand seamlessly across expenses, sales, payments, inventory, and purchases.",
  },
  {
    icon: PlugZap,
    title: "Plug & Play Integration",
    desc: "Ingest PDFs, scanned receipts, Excel workbooks, CSV exports, and JSON payloads through one unified API.",
  },
  {
    icon: ShieldCheck,
    title: "Fully Managed Systems",
    desc: "Isolated workspaces with row-level security, encrypted sessions, and continuous activity audit trails.",
  },
];

const WORKFLOW_STEPS = [
  {
    num: "01",
    icon: UploadCloud,
    title: "Ingest Every Format",
    desc: "Drop invoices, receipts, purchase orders, Excel sheets, CSVs, or scans directly into your encrypted workspace pipeline.",
  },
  {
    num: "02",
    icon: FileSearch,
    title: "Extract & Reconcile",
    desc: "AI parses line items, vendor GSTINs, totals, and dates — then automatically runs three-way matching and flags variances.",
  },
  {
    num: "03",
    icon: BarChart3,
    title: "Approve & Act",
    desc: "Review exceptions side-by-side, query your AI Finance Copilot in plain English, and export clean, reconciled ledgers.",
  },
];

const USE_CASES = [
  {
    id: "finance",
    label: "Finance Teams",
    icon: TrendingUp,
    eyebrow: "CLOSE FASTER EVERY MONTH",
    title: "Eliminate manual data entry across AP and reconciliation.",
    desc: "Automate invoice capture, vendor matching, and variance alerts so your finance team spends time analyzing cashflow instead of keying rows from PDFs.",
    bullets: [
      "Side-by-side PDF & extracted field verification",
      "Automated duplicate & price-mismatch alerts",
      "One-click export to audit-ready CSV and reports",
    ],
    metrics: [
      { label: "Close Time", value: "−68%" },
      { label: "OCR Accuracy", value: "99.4%" },
      { label: "Auto-Matched", value: "94.2%" },
    ],
  },
  {
    id: "founders",
    label: "Founders & CFOs",
    icon: Sparkles,
    eyebrow: "BOARD-READY VISIBILITY",
    title: "Ask your real financial records anything in seconds.",
    desc: "Skip waiting for Friday spreadsheets. Ask DocuScan's AI Copilot about vendor spend, burn spikes, overdue payouts, or inventory risk with instant charts.",
    bullets: [
      "Natural-language queries grounded in live records",
      "Real-time spend, sales, and expense trend lines",
      "Full traceability back to every source document",
    ],
    metrics: [
      { label: "Reporting Lag", value: "0 hrs" },
      { label: "Source Proof", value: "100%" },
      { label: "Leakage Caught", value: "₹4.2L" },
    ],
  },
  {
    id: "operations",
    label: "Operations & AP",
    icon: Building2,
    eyebrow: "ZERO BOTTLENECKS",
    title: "Keep vendors, purchase orders, and inventory perfectly synced.",
    desc: "Every processed purchase updates stock levels, vendor histories, and payment statuses automatically inside one unified command center.",
    bullets: [
      "Unified Invoices, POs, Goods Receipts & Payments",
      "Low-stock alerts tied to invoice velocity",
      "Multi-file batch uploads with live status dock",
    ],
    metrics: [
      { label: "Docs / Hour", value: "1,200+" },
      { label: "Manual Edits", value: "−84%" },
      { label: "Format Support", value: "5+" },
    ],
  },
  {
    id: "accounting",
    label: "Audit & Accounting",
    icon: ShieldCheck,
    eyebrow: "CONTINUOUS COMPLIANCE",
    title: "Every figure traceable, timestamped, and strictly isolated.",
    desc: "Row-level workspace isolation and full activity logs make quarterly audits, GST filings, and internal reviews effortless.",
    bullets: [
      "Immutable timestamped audit logs per action",
      "Row-level tenant isolation across every table",
      "Evidence snapshots attached to reconciliation checks",
    ],
    metrics: [
      { label: "Audit Prep", value: "3× faster" },
      { label: "RLS Isolation", value: "Strict" },
      { label: "Flag Precision", value: "98.1%" },
    ],
  },
];

const TESTIMONIALS = [
  {
    quote:
      "We cut our monthly invoice reconciliation cycle from six days to under four hours. The three-way match caught two duplicate vendor bills in the first week alone.",
    author: "Ananya Deshmukh",
    role: "VP Finance, Crestline Logistics",
    initials: "AD",
  },
  {
    quote:
      "Most OCR tools stop at messy raw text. DocuScan maps line items straight into our ledger, validates GST totals, and lets me ask the Copilot what actually changed.",
    author: "Rohan Malhotra",
    role: "Co-Founder & CFO, LedgerFlow",
    initials: "RM",
  },
  {
    quote:
      "Onboarding took an afternoon. Our operations managers drop Excel sheets and scanned receipts in one place, and our auditors finally have clean evidence trails.",
    author: "Meera Nair",
    role: "Head of Operations, Kestrel Supply",
    initials: "MN",
  },
];

const PRICING_TIERS = [
  {
    name: "Starter",
    tagline: "For early-stage teams automating their first document workflows.",
    monthly: "₹0",
    annual: "₹0",
    suffix: "/month",
    cta: "Start Free",
    featured: false,
    features: [
      "Up to 100 documents / month",
      "PDF, OCR, Excel, CSV & JSON ingestion",
      "Core field & line-item extraction",
      "Vendor, Invoice & Expense modules",
      "Single isolated workspace",
    ],
  },
  {
    name: "Growth",
    tagline: "Full automation engine for scaling finance & operations teams.",
    monthly: "₹4,999",
    annual: "₹3,999",
    suffix: "/month",
    badge: "Most Popular",
    cta: "Get Started",
    featured: true,
    features: [
      "Up to 2,500 documents / month",
      "Automated 3-way match & GST checks",
      "AI Finance Copilot with live charts",
      "Inventory, Sales & Payment tracking",
      "Full activity audit logs & priority support",
    ],
  },
  {
    name: "Enterprise",
    tagline: "Custom volume, security governance, and dedicated deployment.",
    monthly: "Custom",
    annual: "Custom",
    suffix: "",
    cta: "Contact Sales",
    featured: false,
    features: [
      "Unlimited documents & batch queues",
      "Dedicated OCR & custom extraction schemas",
      "Multi-entity workspaces & strict RLS",
      "Custom API pipelines & webhooks",
      "Dedicated solutions architect & SLA",
    ],
  },
];

const FAQS = [
  {
    q: "Which document formats does DocuScan support?",
    a: "DocuScan ingests digital PDFs, scanned PDFs and images via OCR, Excel workbooks (.xlsx/.xls), CSV files, and structured JSON payloads — routing all of them through one consistent extraction and validation pipeline.",
  },
  {
    q: "How accurate is the AI extraction and three-way matching?",
    a: "Structured invoices and spreadsheets typically achieve 98.5%–99.8% field accuracy. Every extracted value carries a confidence score, and three-way reconciliation automatically flags missing goods receipts, date anomalies, or price mismatches against POs.",
  },
  {
    q: "Is our financial data isolated from other businesses?",
    a: "Yes. Every workspace is strictly isolated using authenticated httpOnly sessions and row-level ownership enforcement across documents, vendors, invoices, expenses, and analytics queries.",
  },
  {
    q: "How does the AI Finance Copilot answer questions?",
    a: "The Copilot queries your workspace's actual structured records — never hallucinated templates — returning grounded summaries, vendor rankings, duplicate alerts, low-stock checks, and interactive Recharts visualizations.",
  },
  {
    q: "Can I cancel or upgrade my plan at any time?",
    a: "Absolutely. Start on the Starter tier for free with zero commitment, and upgrade or adjust capacity whenever your document volume grows.",
  },
];

/* ------------------------------------------------------------------ */
/* Component                                                           */
/* ------------------------------------------------------------------ */
export default function Landing() {
  const { user } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [roiOpen, setRoiOpen] = useState(false);
  const [activeCase, setActiveCase] = useState(USE_CASES[0].id);
  const [annual, setAnnual] = useState(true);
  const [openFaq, setOpenFaq] = useState(0);

  const primaryCtaTo = user ? "/app" : "/register";
  const primaryCtaLabel = user ? "Open Workspace" : "Get Started";
  const selectedCase = USE_CASES.find((u) => u.id === activeCase) || USE_CASES[0];

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") {
        setMobileOpen(false);
        setRoiOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="obsidian-scope min-h-screen overflow-x-clip bg-[#050505] text-[#f5f5f5]">
      {/* ================= STICKY GLASS NAVBAR ================= */}
      <header
        className={cn(
          "fixed inset-x-0 top-0 z-40 transition-all duration-300",
          scrolled
            ? "border-b border-white/10 bg-black/65 backdrop-blur-xl"
            : "border-b border-transparent bg-transparent"
        )}
      >
        <div className="mx-auto flex h-[72px] max-w-[1260px] items-center justify-between px-5 sm:px-8">
          <Link to="/" className="shrink-0 focus-visible:outline-none">
            <BrandMark />
          </Link>

          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-7 lg:flex"
          >
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="whitespace-nowrap text-[13.5px] font-medium text-[#b5b5b5] transition-colors hover:text-white"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="hidden items-center gap-2.5 lg:flex">
            {user ? (
              <GlowButton to="/app" size="sm">
                Open Workspace <ArrowRight size={14} />
              </GlowButton>
            ) : (
              <>
                <GlowButton to="/login" variant="secondary" size="sm">
                  Log In
                </GlowButton>
                <GlowButton to="/register" size="sm">
                  Get Started
                </GlowButton>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/[0.12] bg-white/[0.04] text-white lg:hidden"
          >
            {mobileOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>

        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="obsidian-no-css-transition overflow-hidden border-b border-white/10 bg-[#080606]/95 backdrop-blur-xl lg:hidden"
            >
              <div className="space-y-1 px-5 pb-5 pt-3">
                {NAV_LINKS.map((item) => (
                  <a
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className="block rounded-lg px-3 py-2.5 text-[15px] font-medium text-neutral-300 hover:bg-white/[0.05] hover:text-white"
                  >
                    {item.label}
                  </a>
                ))}
                <div className="mt-4 flex flex-col gap-2.5 pt-2 border-t border-white/[0.08]">
                  {user ? (
                    <GlowButton to="/app" onClick={() => setMobileOpen(false)} className="w-full">
                      Open Workspace <ArrowRight size={15} />
                    </GlowButton>
                  ) : (
                    <>
                      <GlowButton
                        to="/login"
                        variant="secondary"
                        onClick={() => setMobileOpen(false)}
                        className="w-full"
                      >
                        Log In
                      </GlowButton>
                      <GlowButton
                        to="/register"
                        onClick={() => setMobileOpen(false)}
                        className="w-full"
                      >
                        Get Started
                      </GlowButton>
                    </>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* ================= HERO SECTION ================= */}
      <section
        id="home"
        className="relative flex min-h-[100svh] flex-col justify-between overflow-hidden pt-28 pb-10 sm:pt-32"
      >
        <EnergyBackdrop imageSrc={heroStreaks} variant="hero" />

        {/* Centered hero content positioned over upper obsidian canvas */}
        <div className="relative z-10 mx-auto flex w-full max-w-[960px] flex-1 flex-col items-center justify-center px-5 text-center sm:px-8">
       
         

          <motion.h1
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.72, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
            className="obsidian-no-css-transition mt-6 max-w-[880px] text-[clamp(2.55rem,6.3vw,5.1rem)] font-semibold leading-[1.03] tracking-[-0.035em] text-white"
            style={{ textShadow: "0 12px 48px rgba(0,0,0,0.72)" }}
          >
            Turn Raw Documents Into{" "}
            <span
              className="bg-clip-text text-transparent"
              style={{
                backgroundImage:
                  "linear-gradient(180deg, #fff4eb 15%, #ffd2ba 62%, #ff7f47 100%)",
              }}
            >
              Audited Intelligence.
            </span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.72, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
            className="obsidian-no-css-transition mt-6 max-w-[600px] text-[15.5px] leading-[1.65] text-[#bdbdbd] sm:text-[17px]"
          >
            DocuScan extracts invoices, receipts, and spreadsheets with AI precision,
            runs automated three-way matching, and turns every record into instant
            financial clarity.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.72, delay: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="obsidian-no-css-transition mt-9 flex flex-wrap items-center justify-center gap-3.5"
          >
            <GlowButton to={primaryCtaTo} size="lg">
              {primaryCtaLabel} <ArrowRight size={16} />
            </GlowButton>
            <GlowButton
              variant="secondary"
              size="lg"
              onClick={() => setRoiOpen(true)}
            >
              <Calculator size={16} className="text-[#ff6b2b]" />
              Calculate ROI
            </GlowButton>
          </motion.div>

          {/* Subtle key metric pills under fold focal glow */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.42 }}
            className="obsidian-no-css-transition mt-10 flex flex-wrap items-center justify-center gap-x-7 gap-y-2 text-[12.5px] text-[#a3a3a3]"
          >
            {[
              "PDF, OCR, Excel, CSV & JSON",
              "99.4% extraction accuracy",
              "Row-level workspace security",
            ].map((item) => (
              <span key={item} className="inline-flex items-center gap-2">
                <Check size={13} className="text-[#ff6b2b]" />
                {item}
              </span>
            ))}
          </motion.div>
        </div>

        {/* Bottom hero fold — Trusted by Funded Startups marquee */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.48 }}
          className="obsidian-no-css-transition relative z-10 mx-auto mt-16 w-full max-w-[1200px] px-5 sm:px-8"
        >
          <p className="mb-5 text-center text-[11px] font-semibold uppercase tracking-[0.2em] text-[#8a8a8a]">
            Trusted by Funded Startups
          </p>
          <div
            className="obsidian-marquee-wrap relative overflow-hidden"
            style={{
              maskImage:
                "linear-gradient(90deg, transparent, black 12%, black 88%, transparent)",
              WebkitMaskImage:
                "linear-gradient(90deg, transparent, black 12%, black 88%, transparent)",
            }}
          >
            <div className="obsidian-marquee-track items-center gap-12 sm:gap-16">
              {[...STARTUP_LOGOS, ...STARTUP_LOGOS].map((brand, idx) => (
                <span
                  key={`${brand}-${idx}`}
                  className="select-none whitespace-nowrap text-[15px] font-semibold tracking-[0.06em] text-white/40 transition-colors hover:text-white/75 sm:text-[16px]"
                >
                  {brand}
                </span>
              ))}
            </div>
          </div>
        </motion.div>
      </section>

      {/* ================= FEATURE GRID (6-CARD VALUE PROPS) ================= */}
      <section id="features" className="relative mx-auto max-w-[1240px] px-5 py-24 sm:px-8 lg:py-32">
        <SectionHeader
          eyebrow="Platform Advantage"
          title="Engineered for high-velocity finance teams."
          subtitle="Replace brittle spreadsheets and manual invoice keying with a unified automation layer built for accuracy, speed, and audit control."
        />

        <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {VALUE_PROPS.map((feat, idx) => {
            const Icon = feat.icon;
            return (
              <ScrollReveal key={feat.title} delay={idx * 0.055}>
                <SpotlightCard className="h-full" innerClassName="p-6 sm:p-7">
                  <div
                    className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#ff4500]/25 bg-[#ff4500]/10 text-[#ff6b2b]"
                    style={{ boxShadow: "inset 0 1px 0 rgba(255,244,235,0.12)" }}
                  >
                    <Icon size={20} strokeWidth={1.8} />
                  </div>
                  <h3 className="mt-5 text-[18px] font-semibold tracking-[-0.02em] text-white">
                    {feat.title}
                  </h3>
                  <p className="mt-2.5 text-[14.5px] leading-[1.6] text-[#a3a3a3]">
                    {feat.desc}
                  </p>
                </SpotlightCard>
              </ScrollReveal>
            );
          })}
        </div>
      </section>

      {/* ================= PRODUCT CAPABILITY SHOWCASE ================= */}
      <section className="relative mx-auto max-w-[1240px] px-5 py-20 sm:px-8 lg:py-28">
        <div
          aria-hidden
          className="pointer-events-none absolute left-1/2 top-1/2 h-[540px] w-[780px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-25 blur-[130px]"
          style={{
            background: "radial-gradient(circle, #ff4500 0%, #4a1200 55%, transparent 78%)",
          }}
        />

        <SectionHeader
          eyebrow="Core Capabilities"
          title="Every module working as one intelligence engine."
          subtitle="From multi-format ingestion to live reconciliation and grounded AI answers — explore the workflows inside your DocuScan workspace."
        />

        <div className="relative mt-14 grid gap-5 lg:grid-cols-12">
          {/* Card 1: Extraction */}
          <ScrollReveal className="lg:col-span-7" delay={0.04}>
            <SpotlightCard className="h-full" innerClassName="flex flex-col justify-between p-6 sm:p-7">
              <div className="mb-6">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.15em] text-[#ff6b2b]">
                  <UploadCloud size={13} /> Docs & Data Extraction
                </span>
                <h3 className="mt-2 text-[22px] font-semibold tracking-[-0.025em] text-white">
                  Universal ingestion with live confidence scoring
                </h3>
                <p className="mt-2 max-w-xl text-[14.5px] leading-relaxed text-[#a3a3a3]">
                  Automatically parse vendors, GSTINs, taxes, and line items across PDFs,
                  scanned images, Excel sheets, CSVs, and JSON files.
                </p>
              </div>
              <ExtractionPreview />
            </SpotlightCard>
          </ScrollReveal>

          {/* Card 2: Three-Way Match */}
          <ScrollReveal className="lg:col-span-5" delay={0.1}>
            <SpotlightCard className="h-full" innerClassName="flex flex-col justify-between p-6 sm:p-7">
              <div className="mb-6">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.15em] text-[#ff6b2b]">
                  <ShieldCheck size={13} /> Validation & Reconciliation
                </span>
                <h3 className="mt-2 text-[22px] font-semibold tracking-[-0.025em] text-white">
                  Automated three-way matching
                </h3>
                <p className="mt-2 text-[14.5px] leading-relaxed text-[#a3a3a3]">
                  Cross-check invoices against POs and goods receipts with instant GST
                  and price-variance flags.
                </p>
              </div>
              <ReconciliationPreview />
            </SpotlightCard>
          </ScrollReveal>

          {/* Card 3: Analytics */}
          <ScrollReveal className="lg:col-span-5" delay={0.12}>
            <SpotlightCard className="h-full" innerClassName="flex flex-col justify-between p-6 sm:p-7">
              <div className="mb-6">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.15em] text-[#ff6b2b]">
                  <BarChart3 size={13} /> Financial Analytics
                </span>
                <h3 className="mt-2 text-[22px] font-semibold tracking-[-0.025em] text-white">
                  Real-time cashflow visibility
                </h3>
                <p className="mt-2 text-[14.5px] leading-relaxed text-[#a3a3a3]">
                  Monitor monthly spend, sales velocity, vendor concentration, and
                  outstanding payables as documents clear.
                </p>
              </div>
              <AnalyticsPreview />
            </SpotlightCard>
          </ScrollReveal>

          {/* Card 4: AI Copilot */}
          <ScrollReveal className="lg:col-span-7" delay={0.16}>
            <SpotlightCard className="h-full" innerClassName="flex flex-col justify-between p-6 sm:p-7">
              <div className="mb-6">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.15em] text-[#ff6b2b]">
                  <Bot size={13} /> AI Finance Copilot
                </span>
                <h3 className="mt-2 text-[22px] font-semibold tracking-[-0.025em] text-white">
                  Interactive answers grounded in your real ledger
                </h3>
                <p className="mt-2 max-w-xl text-[14.5px] leading-relaxed text-[#a3a3a3]">
                  Click a sample prompt below to preview how Copilot surfaces duplicate
                  invoices, top suppliers, and low-stock risks immediately.
                </p>
              </div>
              <CopilotPreview />
            </SpotlightCard>
          </ScrollReveal>
        </div>
      </section>

      {/* ================= 3-STEP WORKFLOW ================= */}
      <section id="how-it-works" className="relative mx-auto max-w-[1240px] px-5 py-24 sm:px-8 lg:py-32">
        <SectionHeader
          eyebrow="How It Works"
          title="Three steps from raw files to reconciled truth."
          subtitle="No brittle templates or lengthy onboarding cycles — upload once and let DocuScan handle extraction, auditing, and reporting."
        />

        <div className="relative mt-16 grid gap-6 md:grid-cols-3 md:gap-8">
          {/* Desktop horizontal connector line */}
          <div
            aria-hidden
            className="pointer-events-none absolute left-[12%] right-[12%] top-[54px] hidden h-px md:block"
            style={{
              background:
                "linear-gradient(90deg, rgba(255,69,0,0.08), rgba(255,107,43,0.55) 35%, rgba(255,244,235,0.65) 50%, rgba(255,107,43,0.55) 65%, rgba(255,69,0,0.08))",
            }}
          />

          {WORKFLOW_STEPS.map((step, i) => {
            const Icon = step.icon;
            return (
              <ScrollReveal key={step.num} delay={i * 0.1}>
                <SpotlightCard className="h-full" innerClassName="p-7">
                  <div className="flex items-center justify-between">
                    <span
                      className="text-[48px] font-bold leading-none tracking-[-0.04em] bg-clip-text text-transparent select-none"
                      style={{
                        backgroundImage:
                          "linear-gradient(180deg, rgba(255,244,235,0.34) 0%, rgba(255,107,43,0.22) 60%, rgba(74,18,0,0.18) 100%)",
                      }}
                    >
                      {step.num}
                    </span>
                    <div
                      className="relative flex h-11 w-11 items-center justify-center rounded-xl border border-[#ff4500]/30 bg-[#120b09] text-[#ff6b2b]"
                      style={{ boxShadow: "0 0 24px -8px rgba(255,69,0,0.55)" }}
                    >
                      <Icon size={19} />
                    </div>
                  </div>
                  <h3 className="mt-7 text-[20px] font-semibold tracking-[-0.02em] text-white">
                    {step.title}
                  </h3>
                  <p className="mt-3 text-[14.5px] leading-[1.65] text-[#a3a3a3]">
                    {step.desc}
                  </p>
                </SpotlightCard>
              </ScrollReveal>
            );
          })}
        </div>
      </section>

      {/* ================= USE CASES + TESTIMONIALS ================= */}
      <section className="relative mx-auto max-w-[1240px] px-5 py-20 sm:px-8 lg:py-28">
        <SectionHeader
          eyebrow="Built For Modern Teams"
          title="Clarity for every stakeholder in the ledger."
          subtitle="Whether you run month-end close, audit vendor bills, or steer company cashflow, DocuScan adapts to how your team operates."
        />

        {/* Interactive Use-Case Showcase */}
        <ScrollReveal className="mt-12">
          <SpotlightCard featured={false} innerClassName="p-5 sm:p-8">
            <div className="flex flex-wrap gap-2 border-b border-white/[0.08] pb-5">
              {USE_CASES.map((u) => {
                const Icon = u.icon;
                const active = u.id === activeCase;
                return (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => setActiveCase(u.id)}
                    className={cn(
                      "inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-[13px] font-medium transition-all",
                      active
                        ? "border-[#ff4500]/50 bg-[#ff4500]/15 text-white shadow-[0_0_24px_-10px_rgba(255,69,0,0.7)]"
                        : "border-white/[0.08] bg-white/[0.03] text-[#a3a3a3] hover:border-white/[0.16] hover:text-white"
                    )}
                  >
                    <Icon size={14} className={active ? "text-[#ff6b2b]" : "text-neutral-400"} />
                    {u.label}
                  </button>
                );
              })}
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={selectedCase.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.25 }}
                className="mt-7 grid gap-8 lg:grid-cols-12 lg:items-center"
              >
                <div className="lg:col-span-7">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#ff6b2b]">
                    {selectedCase.eyebrow}
                  </p>
                  <h3 className="mt-2.5 text-[clamp(1.45rem,2.6vw,2.05rem)] font-semibold leading-[1.15] tracking-[-0.025em] text-white">
                    {selectedCase.title}
                  </h3>
                  <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-[#a3a3a3]">
                    {selectedCase.desc}
                  </p>
                  <ul className="mt-6 space-y-2.5">
                    {selectedCase.bullets.map((b) => (
                      <li key={b} className="flex items-center gap-2.5 text-[14px] text-neutral-200">
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[#ff4500]/35 bg-[#ff4500]/12 text-[#ff6b2b]">
                          <Check size={11} strokeWidth={2.6} />
                        </span>
                        {b}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="lg:col-span-5">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:grid-cols-1">
                    {selectedCase.metrics.map((m) => (
                      <div
                        key={m.label}
                        className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-[#070606] px-5 py-4"
                      >
                        <span className="text-[12.5px] font-medium text-[#a3a3a3]">
                          {m.label}
                        </span>
                        <span className="text-[22px] font-semibold tracking-[-0.03em] text-white">
                          {m.value}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </SpotlightCard>
        </ScrollReveal>

        {/* Testimonials 3-Column Grid */}
        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {TESTIMONIALS.map((t, i) => (
            <ScrollReveal key={t.author} delay={i * 0.08}>
              <SpotlightCard className="h-full" innerClassName="flex flex-col justify-between p-6 sm:p-7">
                <p className="text-[15px] leading-[1.68] text-neutral-200">
                  “{t.quote}”
                </p>
                <div className="mt-6 flex items-center gap-3 border-t border-white/[0.07] pt-5">
                  <span
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#ff4500]/35 bg-[#160d0b] text-[12px] font-semibold text-[#ffd7c2]"
                    style={{ boxShadow: "0 0 18px -6px rgba(255,69,0,0.45)" }}
                  >
                    {t.initials}
                  </span>
                  <div>
                    <p className="text-[14px] font-semibold text-white">{t.author}</p>
                    <p className="text-[12.5px] text-[#8a8a8a]">{t.role}</p>
                  </div>
                </div>
              </SpotlightCard>
            </ScrollReveal>
          ))}
        </div>
      </section>

      {/* ================= PRICING TIERS ================= */}
      <section id="pricing" className="relative mx-auto max-w-[1240px] px-5 py-24 sm:px-8 lg:py-32">
        <SectionHeader
          eyebrow="Pricing"
          title="Simple, transparent plans that scale with volume."
          subtitle="Start free with your first isolated workspace. Upgrade when you are ready for full three-way automation and AI Copilot intelligence."
        />

        {/* Monthly / Annual Toggle */}
        <div className="mt-9 flex justify-center">
          <div className="inline-flex items-center gap-1 rounded-full border border-white/[0.1] bg-white/[0.03] p-1">
            <button
              type="button"
              onClick={() => setAnnual(false)}
              className={cn(
                "rounded-full px-4 py-1.5 text-[13px] font-medium transition-all",
                !annual ? "bg-white/[0.12] text-white" : "text-[#a3a3a3] hover:text-white"
              )}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setAnnual(true)}
              className={cn(
                "inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-[13px] font-medium transition-all",
                annual
                  ? "bg-[#ff4500]/20 text-white border border-[#ff4500]/40"
                  : "text-[#a3a3a3] hover:text-white"
              )}
            >
              Annual
              <span className="rounded-full bg-[#ff4500] px-2 py-0.5 text-[10px] font-semibold text-white">
                −20%
              </span>
            </button>
          </div>
        </div>

        <div className="mt-12 grid gap-5 lg:grid-cols-3">
          {PRICING_TIERS.map((tier, idx) => (
            <ScrollReveal key={tier.name} delay={idx * 0.08}>
              <SpotlightCard
                featured={tier.featured}
                className="h-full"
                innerClassName="flex flex-col p-7"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-[20px] font-semibold tracking-[-0.02em] text-white">
                    {tier.name}
                  </h3>
                  {tier.badge && (
                    <span className="rounded-full border border-[#ff4500]/45 bg-[#ff4500]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#ff9366]">
                      {tier.badge}
                    </span>
                  )}
                </div>
                <p className="mt-2 min-h-[42px] text-[13.5px] leading-relaxed text-[#a3a3a3]">
                  {tier.tagline}
                </p>

                <div className="mt-6 flex items-baseline gap-1.5 border-b border-white/[0.08] pb-6">
                  <span className="text-[40px] font-semibold leading-none tracking-[-0.04em] text-white">
                    {annual ? tier.annual : tier.monthly}
                  </span>
                  {tier.suffix && (
                    <span className="text-[13.5px] text-[#8a8a8a]">{tier.suffix}</span>
                  )}
                </div>

                <ul className="mt-6 flex-1 space-y-3">
                  {tier.features.map((f) => (
                    <li key={f} className="flex items-start gap-2.5 text-[13.5px] text-neutral-300">
                      <Check
                        size={15}
                        className={cn(
                          "mt-0.5 shrink-0",
                          tier.featured ? "text-[#ff6b2b]" : "text-neutral-400"
                        )}
                      />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-8">
                  {tier.name === "Enterprise" ? (
                    <GlowButton href="#contact" variant="secondary" className="w-full">
                      {tier.cta} <ArrowUpRight size={15} />
                    </GlowButton>
                  ) : (
                    <GlowButton
                      to={primaryCtaTo}
                      variant={tier.featured ? "primary" : "secondary"}
                      className="w-full"
                    >
                      {user ? "Open Workspace" : tier.cta} <ArrowRight size={15} />
                    </GlowButton>
                  )}
                </div>
              </SpotlightCard>
            </ScrollReveal>
          ))}
        </div>
      </section>

      {/* ================= FAQ ACCORDION ================= */}
      <section className="mx-auto max-w-[820px] px-5 py-20 sm:px-8 lg:py-24">
        <SectionHeader
          eyebrow="FAQ"
          title="Answers before you dive in."
          subtitle="Everything teams usually ask about ingestion formats, accuracy, security, and workspace isolation."
        />

        <div className="mt-12 divide-y divide-white/[0.08] border-y border-white/[0.08]">
          {FAQS.map((item, idx) => {
            const open = openFaq === idx;
            return (
              <div key={item.q}>
                <button
                  type="button"
                  onClick={() => setOpenFaq(open ? -1 : idx)}
                  aria-expanded={open}
                  className="flex w-full items-center justify-between gap-4 py-5 text-left transition-colors hover:text-white"
                >
                  <span
                    className={cn(
                      "text-[15.5px] font-medium tracking-[-0.01em] transition-colors sm:text-[16.5px]",
                      open ? "text-white" : "text-neutral-200"
                    )}
                  >
                    {item.q}
                  </span>
                  <motion.span
                    animate={{ rotate: open ? 180 : 0 }}
                    transition={{ duration: 0.22 }}
                    className={cn(
                      "obsidian-no-css-transition flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition-colors",
                      open
                        ? "border-[#ff4500]/45 bg-[#ff4500]/15 text-[#ff6b2b]"
                        : "border-white/[0.1] bg-white/[0.03] text-neutral-300"
                    )}
                  >
                    {open ? <Minus size={15} /> : <Plus size={15} />}
                  </motion.span>
                </button>
                <AnimatePresence initial={false}>
                  {open && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
                      className="obsidian-no-css-transition overflow-hidden"
                    >
                      <p className="pb-5 pr-8 text-[14.5px] leading-[1.68] text-[#a3a3a3]">
                        {item.a}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </section>

      {/* ================= CLOSING CTA BANNER ================= */}
      <section className="mx-auto max-w-[1240px] px-5 pt-10 pb-24 sm:px-8">
        <ScrollReveal>
          <div className="relative overflow-hidden rounded-3xl border border-white/[0.1] bg-[#0a0707] px-6 py-20 text-center sm:px-12 sm:py-24">
            <BottomEmberGlow />
            <div className="relative z-10 mx-auto max-w-2xl">
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/[0.12] bg-black/40 px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#ffd7c2] backdrop-blur-md">
                <Sparkles size={12} className="text-[#ff6b2b]" />
                Ready to Automate
              </div>
              <h2 className="text-[clamp(2rem,4.5vw,3.4rem)] font-semibold leading-[1.06] tracking-[-0.035em] text-white">
                Automate every invoice. Audit every rupee.
              </h2>
              <p className="mx-auto mt-4 max-w-lg text-[15.5px] leading-relaxed text-[#bdbdbd]">
                Launch your isolated DocuScan workspace in seconds and process your
                first batch of documents with zero manual entry.
              </p>
              <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
                <GlowButton to={primaryCtaTo} size="lg">
                  {primaryCtaLabel} <ArrowRight size={16} />
                </GlowButton>
                <GlowButton
                  variant="secondary"
                  size="lg"
                  onClick={() => setRoiOpen(true)}
                >
                  Estimate Savings
                </GlowButton>
              </div>
            </div>
          </div>
        </ScrollReveal>
      </section>

      {/* ================= FOOTER ================= */}
      <footer id="contact" className="border-t border-white/[0.08] bg-[#050505]">
        <div className="mx-auto max-w-[1240px] px-5 py-14 sm:px-8">
          <div className="grid gap-10 md:grid-cols-12">
            <div className="md:col-span-5">
              <Link to="/" className="inline-flex">
                <BrandMark />
              </Link>
              <p className="mt-4 max-w-xs text-[13.5px] leading-relaxed text-[#8a8a8a]">
                AI-powered document extraction, three-way reconciliation, and grounded
                financial intelligence for modern teams.
              </p>
              <a
                href="mailto:hello@docuscan.ai"
                className="mt-4 inline-flex items-center gap-2 text-[13px] text-[#c7c7c7] transition-colors hover:text-[#ff6b2b]"
              >
                <Mail size={14} className="text-[#ff6b2b]" />
                hello@docuscan.ai
              </a>
            </div>

            <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 md:col-span-7">
              <div>
                <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-white/90">
                  Product
                </p>
                <ul className="mt-4 space-y-2.5 text-[13.5px] text-[#8a8a8a]">
                  <li><a href="#features" className="transition-colors hover:text-white">Features</a></li>
                  <li><a href="#how-it-works" className="transition-colors hover:text-white">How It Works</a></li>
                  <li><a href="#pricing" className="transition-colors hover:text-white">Pricing</a></li>
                  <li><Link to="/app" className="transition-colors hover:text-white">Workspace</Link></li>
                </ul>
              </div>
              <div>
                <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-white/90">
                  Account
                </p>
                <ul className="mt-4 space-y-2.5 text-[13.5px] text-[#8a8a8a]">
                  <li><Link to="/login" className="transition-colors hover:text-white">Log In</Link></li>
                  <li><Link to="/signup" className="transition-colors hover:text-white">Create Account</Link></li>
                  <li>
                    <button
                      type="button"
                      onClick={() => setRoiOpen(true)}
                      className="transition-colors hover:text-white"
                    >
                      ROI Calculator
                    </button>
                  </li>
                </ul>
              </div>
              <div>
                <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-white/90">
                  Trust
                </p>
                <ul className="mt-4 space-y-2.5 text-[13.5px] text-[#8a8a8a]">
                  <li><a href="#features" className="transition-colors hover:text-white">Row-Level Security</a></li>
                  <li><a href="#features" className="transition-colors hover:text-white">Audit Logs</a></li>
                  <li><a href="#contact" className="transition-colors hover:text-white">Support</a></li>
                </ul>
              </div>
            </div>
          </div>

          <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-white/[0.08] pt-7 sm:flex-row sm:items-center">
            <p className="text-[12.5px] text-[#7a7a7a]">
              © {new Date().getFullYear()} DocuScan. All rights reserved.
            </p>
            <div className="flex items-center gap-3">
              {[
                { label: "X", Icon: FaXTwitter, href: "#contact" },
                { label: "LinkedIn", Icon: FaLinkedinIn, href: "#contact" },
                { label: "GitHub", Icon: FaGithub, href: "#contact" },
              ].map(({ label, Icon, href }) => (
                <a
                  key={label}
                  href={href}
                  aria-label={label}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.03] text-[#a3a3a3] transition-colors hover:border-[#ff4500]/40 hover:text-white"
                >
                  <Icon size={14} />
                </a>
              ))}
            </div>
          </div>
        </div>
      </footer>

      <RoiModal
        open={roiOpen}
        onClose={() => setRoiOpen(false)}
        ctaTo={primaryCtaTo}
        ctaLabel={primaryCtaLabel}
      />
    </div>
  );
}
