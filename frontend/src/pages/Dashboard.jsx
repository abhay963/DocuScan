import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  Legend, ReferenceLine,
} from "recharts";
import {
  TrendingUp, TrendingDown, Wallet, FileText, Users, Package,
  ArrowUpRight, AlertTriangle, Clock, Upload, FileUp, Receipt,
  BarChart3, Sparkles,
} from "lucide-react";
import { toast } from "react-toastify";

import { api } from "../lib/api";
import { useTheme } from "../lib/theme";
import { Card, PageHeader, Skeleton, EmptyState, Badge } from "../components/ui";
import { formatCurrency, formatDateTime, formatNumber, formatFileSize, DOC_TYPE_LABELS } from "../lib/format";

const STATUS_COLORS = {
  paid: "#10b981",
  partial: "#f59e0b",
  pending: "#f97316",
  overdue: "#f43f5e",
  draft: "#94a3b8",
  cancelled: "#64748b",
};

function useAnimatedNumber(target) {
  const [val, setVal] = useState(0);
  useEffect(() => {
    const duration = 850;
    const start = performance.now();
    let raf;
    const tick = (now) => {
      const p = Math.min(1, (now - start) / duration);
      setVal(target * (1 - Math.pow(1 - p, 3)));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target]);
  return val;
}

function AnimatedMoney({ value }) {
  return <>{formatCurrency(useAnimatedNumber(Number(value) || 0))}</>;
}

const fadeUp = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
};

export default function Dashboard() {
  const { isDark } = useTheme();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [docs, setDocs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [months, setMonths] = useState(6);

  useEffect(() => {
    Promise.allSettled([
      api("/analytics/dashboard"),
      api("/documents", { params: { limit: 5 } }),
    ]).then(([dash, docRes]) => {
      if (dash.status === "fulfilled") setData(dash.value.data);
      else toast.error(dash.reason?.message || "Failed to load dashboard");
      if (docRes.status === "fulfilled") setDocs(docRes.value.data || []);
      setLoading(false);
    });
  }, []);

  const monthly = useMemo(() => {
    const rows = (data?.monthly || []).slice().reverse();
    return rows.slice(-months);
  }, [data, months]);

  const trends = useMemo(() => {
    const m = (data?.monthly || []).slice().reverse();
    if (m.length < 2) return { revenue: null, expenses: null };
    const half = Math.floor(m.length / 2);
    const prev = m.slice(0, half).reduce((s, r) => s + (r.revenue || 0), 0);
    const curr = m.slice(half).reduce((s, r) => s + (r.revenue || 0), 0);
    const prevE = m.slice(0, half).reduce((s, r) => s + (r.expenses || 0), 0);
    const currE = m.slice(half).reduce((s, r) => s + (r.expenses || 0), 0);
    const pct = (a, b) => (b === 0 ? null : ((a - b) / b) * 100);
    return { revenue: pct(curr, prev), expenses: pct(currE, prevE) };
  }, [data]);

  const tooltipStyle = useMemo(
    () => ({
      borderRadius: 12,
      border: isDark ? "1px solid rgba(255, 69, 0, 0.35)" : "1px solid #e5e7eb",
      background: isDark ? "rgba(18, 14, 14, 0.96)" : "#ffffff",
      color: isDark ? "#f5f5f5" : "#111827",
      fontSize: 12,
      boxShadow: isDark
        ? "0 18px 40px -12px rgba(0, 0, 0, 0.85)"
        : "0 12px 30px -10px rgba(15, 23, 42, 0.14)",
    }),
    [isDark]
  );

  const axisTick = useMemo(
    () => ({ fontSize: 11, fill: isDark ? "#a1a1aa" : "#6b7280" }),
    [isDark]
  );
  const gridStroke = isDark ? "rgba(255, 255, 255, 0.06)" : "#e5e7eb";
  const barCursor = isDark ? "rgba(255, 69, 0, 0.08)" : "rgba(249, 115, 22, 0.08)";

  const hasData =
    data &&
    (data.kpis.totalRevenue > 0 || data.kpis.totalExpenses > 0 ||
      data.kpis.invoiceCount > 0 || data.kpis.documentCount > 0);

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-32" />)}
        </div>
        <Skeleton className="h-80" />
        <div className="grid gap-4 lg:grid-cols-3">
          <Skeleton className="h-64 lg:col-span-2" />
          <Skeleton className="h-64" />
        </div>
      </div>
    );
  }

  if (!hasData) {
    return (
      <div>
        <PageHeader title="Dashboard" subtitle="Your business at a glance" />
        <EmptyState
          icon={Sparkles}
          title="No business data yet"
          description="Upload invoices, receipts or spreadsheets to start seeing revenue, expenses, reconciliation and AI-powered analytics. Every figure is computed from your real records."
          action={
            <Link
              to="/app/documents"
              className="obsidian-btn-primary inline-flex items-center gap-2 rounded-[10px] px-5 py-2.5 text-[13.5px] font-medium"
            >
              <Upload size={15} /> Upload your first document
            </Link>
          }
        />
      </div>
    );
  }

  const k = data.kpis;
  const net = k.netPosition;

  const kpis = [
    { label: "Total revenue", value: <AnimatedMoney value={k.totalRevenue} />, icon: TrendingUp, hint: "From sales records", trend: trends.revenue, to: "/app/sales" },
    { label: "Total expenses", value: <AnimatedMoney value={k.totalExpenses} />, icon: Wallet, hint: "Across all categories", trend: trends.expenses, invert: true, to: "/app/expenses" },
    { label: "Net position", value: <AnimatedMoney value={Math.abs(net)} />, icon: net >= 0 ? TrendingUp : TrendingDown, hint: net >= 0 ? "Revenue exceeds expenses" : "Expenses exceed revenue", to: "/app/analytics" },
    { label: "Outstanding", value: <AnimatedMoney value={k.outstandingReceivables} />, icon: Clock, hint: "Unpaid / partial invoices", to: "/app/invoices" },
  ];

  const secondary = [
    { label: "Invoices", value: formatNumber(k.invoiceCount), sub: `${formatCurrency(k.invoiceValue)} total`, icon: FileText, to: "/app/invoices" },
    { label: "Vendors", value: formatNumber(k.vendorCount), sub: "Active suppliers", icon: Users, to: "/app/vendors" },
    { label: "Products", value: formatNumber(k.productCount), sub: "Tracked SKUs", icon: Package, to: "/app/inventory" },
    { label: "Documents", value: formatNumber(k.documentCount || 0), sub: "Processed files", icon: FileUp, to: "/app/documents" },
  ];

  const invoiceDonut = (data.invoiceStatus || []).map((s) => ({
    name: s.status?.replace(/_/g, " ") || "unknown",
    value: s.count,
    total: s.total,
    fill: STATUS_COLORS[s.status] || "#94a3b8",
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        subtitle="Live metrics computed from your business records"
        actions={
          <div className="flex items-center gap-2.5">
            {/* Timeframe Switcher */}
            <div className="flex rounded-[10px] border border-gray-200 bg-gray-100 p-1 dark:border-white/10 dark:bg-white/[0.05]">
              {[3, 6, 12].map((m) => (
                <button
                  type="button"
                  key={m}
                  onClick={() => setMonths(m)}
                  className={`rounded-[7px] px-3 py-1.5 text-[12px] font-semibold transition-all ${
                    months === m
                      ? "bg-orange-500 text-white shadow-sm"
                      : "text-gray-600 hover:text-gray-900 dark:text-zinc-400 dark:hover:text-white"
                  }`}
                >
                  {m}M
                </button>
              ))}
            </div>
            <Link
              to="/app/documents"
              className="obsidian-btn-primary inline-flex items-center gap-2 rounded-[10px] px-4 py-2 text-[13.5px] font-medium"
            >
              <Upload size={15} /> Upload
            </Link>
          </div>
        }
      />

      {/* Primary KPI cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi, i) => (
          <motion.div
            key={kpi.label}
            {...fadeUp}
            transition={{ delay: i * 0.05, ease: [0.22, 1, 0.36, 1] }}
            className="obsidian-no-css-transition"
          >
            <Link to={kpi.to} className="group block">
              <Card className="p-5 transition-all hover:-translate-y-0.5 hover:border-orange-300 hover:shadow-md dark:hover:border-orange-500/40 dark:hover:shadow-[0_14px_40px_-18px_rgba(255,69,0,0.35)]">
                <div className="flex items-start justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gray-100 text-gray-700 transition-colors group-hover:bg-orange-50 group-hover:text-orange-600 dark:bg-white/[0.06] dark:text-orange-400 dark:group-hover:bg-orange-500/15">
                    <kpi.icon size={18} />
                  </div>
                  {kpi.trend != null && (
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                        (kpi.trend >= 0) !== !!kpi.invert
                          ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/12 dark:text-emerald-300"
                          : "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/12 dark:text-rose-300"
                      }`}
                    >
                      {kpi.trend >= 0 ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
                      {Math.abs(kpi.trend).toFixed(0)}%
                    </span>
                  )}
                </div>
                <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.14em] text-gray-500 dark:text-zinc-400">
                  {kpi.label}
                </p>
                <p className="mt-1 text-[25px] font-semibold tracking-[-0.03em] text-gray-900 dark:text-white tabular-nums">
                  {kpi.value}
                </p>
                <p className="mt-1 text-[12px] text-gray-500 dark:text-zinc-400">{kpi.hint}</p>
              </Card>
            </Link>
          </motion.div>
        ))}
      </div>

      {/* Secondary mini stat cards */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {secondary.map((s, i) => (
          <motion.div
            key={s.label}
            {...fadeUp}
            transition={{ delay: 0.1 + i * 0.04, ease: [0.22, 1, 0.36, 1] }}
            className="obsidian-no-css-transition"
          >
            <Link
              to={s.to}
              className="group flex items-center gap-3 rounded-xl border border-gray-200 bg-white px-4 py-3.5 transition-all hover:border-orange-300 hover:shadow-sm dark:border-white/10 dark:bg-[#120e0e] dark:hover:border-orange-500/35"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gray-100 text-gray-700 transition-colors group-hover:bg-orange-50 group-hover:text-orange-600 dark:bg-white/[0.06] dark:text-orange-400 dark:group-hover:bg-orange-500/15">
                <s.icon size={15} />
              </div>
              <div className="min-w-0">
                <p className="text-lg font-semibold leading-tight tracking-[-0.02em] text-gray-900 dark:text-white tabular-nums">
                  {s.value}
                </p>
                <p className="truncate text-[11.5px] text-gray-500 dark:text-zinc-400">
                  {s.label} · {s.sub}
                </p>
              </div>
              <ArrowUpRight
                size={14}
                className="ml-auto text-gray-400 transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-orange-500 dark:text-zinc-500 dark:group-hover:text-orange-400"
              />
            </Link>
          </motion.div>
        ))}
      </div>

      {/* Main charts row */}
      <div className="grid gap-4 lg:grid-cols-3">
        <motion.div
          {...fadeUp}
          transition={{ delay: 0.15 }}
          className="obsidian-no-css-transition lg:col-span-2"
        >
          <Card className="h-full p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-[15.5px] font-semibold tracking-[-0.015em] text-gray-900 dark:text-white">
                  Revenue vs Expenses
                </h3>
                <p className="text-[12px] text-gray-500 dark:text-zinc-400">
                  Last {months} months · hover to inspect
                </p>
              </div>
              <div className="flex items-center gap-4 text-[12px] font-medium text-gray-600 dark:text-zinc-300">
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                  Revenue
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-orange-500" />
                  Expenses
                </span>
              </div>
            </div>
            {monthly.length ? (
              <ResponsiveContainer width="100%" height={300}>
                <AreaChart data={monthly} margin={{ top: 5, right: 8, left: -14, bottom: 0 }}>
                  <defs>
                    <linearGradient id="dRev" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#10b981" stopOpacity={isDark ? 0.34 : 0.24} />
                      <stop offset="100%" stopColor="#10b981" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="dExp" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#ff4500" stopOpacity={isDark ? 0.36 : 0.22} />
                      <stop offset="100%" stopColor="#ff4500" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                  <XAxis dataKey="month" tick={axisTick} tickLine={false} axisLine={false} />
                  <YAxis tick={axisTick} tickLine={false} axisLine={false} tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`} />
                  <Tooltip
                    contentStyle={tooltipStyle}
                    labelStyle={{ color: isDark ? "#f5f5f5" : "#111827", fontWeight: 600 }}
                    formatter={(v, name) => [formatCurrency(v), name === "revenue" ? "Revenue" : "Expenses"]}
                  />
                  <Legend wrapperStyle={{ display: "none" }} />
                  <Area type="monotone" dataKey="revenue" stroke="#10b981" strokeWidth={2.2} fill="url(#dRev)" activeDot={{ r: 4, fill: "#d1fae5", stroke: "#10b981" }} />
                  <Area type="monotone" dataKey="expenses" stroke="#f97316" strokeWidth={2.2} fill="url(#dExp)" activeDot={{ r: 4, fill: "#fff4eb", stroke: "#ff4500" }} />
                  <ReferenceLine y={0} stroke={gridStroke} />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-[300px] items-center justify-center text-sm text-gray-500 dark:text-zinc-400">
                Add sales and expense records to see trends
              </div>
            )}
          </Card>
        </motion.div>

        {/* Invoice status donut */}
        <motion.div
          {...fadeUp}
          transition={{ delay: 0.2 }}
          className="obsidian-no-css-transition"
        >
          <Card
            className="flex h-full cursor-pointer flex-col p-5 hover:border-orange-300 dark:hover:border-orange-500/40"
            onClick={() => navigate("/app/invoices")}
          >
            <h3 className="text-[15.5px] font-semibold tracking-[-0.015em] text-gray-900 dark:text-white">
              Invoice status
            </h3>
            <p className="mb-2 text-[12px] text-gray-500 dark:text-zinc-400">Click to view invoices</p>
            {invoiceDonut.length ? (
              <div className="relative flex-1">
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart>
                    <Pie data={invoiceDonut} dataKey="value" nameKey="name" innerRadius={60} outerRadius={90} paddingAngle={3} strokeWidth={0}>
                      {invoiceDonut.map((d) => <Cell key={d.name} fill={d.fill} />)}
                    </Pie>
                    <Tooltip
                      contentStyle={tooltipStyle}
                      formatter={(v, n, p) => [`${v} invoices · ${formatCurrency(p.payload.total)}`, n]}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <p className="text-3xl font-semibold text-gray-900 dark:text-white tabular-nums">
                    {k.invoiceCount}
                  </p>
                  <p className="text-[11px] font-medium text-gray-500 dark:text-zinc-400">
                    invoices
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex flex-1 items-center justify-center text-sm text-gray-500 dark:text-zinc-400">
                No invoices yet
              </div>
            )}
            <div className="mt-3 flex flex-wrap gap-2">
              {invoiceDonut.map((d) => (
                <span
                  key={d.name}
                  className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 bg-gray-100 px-2.5 py-1 text-[11px] font-medium capitalize text-gray-700 dark:border-white/10 dark:bg-white/[0.05] dark:text-zinc-300"
                >
                  <span className="h-2 w-2 rounded-full" style={{ background: d.fill }} />
                  {d.name} · {d.value}
                </span>
              ))}
            </div>
          </Card>
        </motion.div>
      </div>

      {/* Second charts row */}
      <div className="grid gap-4 lg:grid-cols-3">
        {/* Top vendors */}
        <motion.div
          {...fadeUp}
          transition={{ delay: 0.25 }}
          className="obsidian-no-css-transition"
        >
          <Card
            className="h-full cursor-pointer p-5 hover:border-orange-300 dark:hover:border-orange-500/40"
            onClick={() => navigate("/app/vendors")}
          >
            <div className="mb-3">
              <h3 className="text-[15.5px] font-semibold tracking-[-0.015em] text-gray-900 dark:text-white">
                Top vendors
              </h3>
              <p className="text-[12px] text-gray-500 dark:text-zinc-400">By total spend · click for vendors</p>
            </div>
            {data.vendorSpend?.length ? (
              <ResponsiveContainer width="100%" height={230}>
                <BarChart data={data.vendorSpend.slice(0, 6)} layout="vertical" margin={{ left: 8, right: 16, top: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} horizontal={false} />
                  <XAxis type="number" hide />
                  <YAxis
                    type="category"
                    dataKey="vendor"
                    width={100}
                    tick={{ fontSize: 10.5, fill: isDark ? "#a1a1aa" : "#4b5563" }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    contentStyle={tooltipStyle}
                    formatter={(v, n, p) => [formatCurrency(v), `${p.payload.count} expense${p.payload.count > 1 ? "s" : ""}`]}
                    cursor={{ fill: barCursor }}
                  />
                  <Bar dataKey="total" radius={[0, 6, 6, 0]} barSize={14}>
                    {data.vendorSpend.slice(0, 6).map((_, i) => (
                      <Cell
                        key={i}
                        fill={
                          i === 0
                            ? "#ff4500"
                            : i === 1
                              ? "#f97316"
                              : i === 2
                                ? "#fb923c"
                                : isDark
                                  ? "#52525b"
                                  : "#9ca3af"
                        }
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-[230px] items-center justify-center text-sm text-gray-500 dark:text-zinc-400">
                No expense data yet
              </div>
            )}
          </Card>
        </motion.div>

        {/* Category spend */}
        <motion.div
          {...fadeUp}
          transition={{ delay: 0.3 }}
          className="obsidian-no-css-transition"
        >
          <Card
            className="h-full cursor-pointer p-5 hover:border-orange-300 dark:hover:border-orange-500/40"
            onClick={() => navigate("/app/expenses")}
          >
            <h3 className="text-[15.5px] font-semibold tracking-[-0.015em] text-gray-900 dark:text-white">
              Spending by category
            </h3>
            <p className="mb-4 text-[12px] text-gray-500 dark:text-zinc-400">Top expense categories</p>
            {data.categorySpend?.length ? (
              <div className="space-y-3.5">
                {data.categorySpend.slice(0, 6).map((c, i) => {
                  const max = data.categorySpend[0]?.total || 1;
                  const pct = (c.total / max) * 100;
                  return (
                    <div key={c.category}>
                      <div className="mb-1.5 flex items-baseline justify-between text-[12.5px]">
                        <span className="font-medium text-gray-600 dark:text-zinc-300">{c.category}</span>
                        <span className="font-semibold text-gray-900 dark:text-white tabular-nums">
                          {formatCurrency(c.total)}
                        </span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-gray-100 dark:bg-white/[0.06]">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${pct}%` }}
                          transition={{ duration: 0.7, delay: i * 0.06, ease: "easeOut" }}
                          className="obsidian-no-css-transition h-full rounded-full"
                          style={{
                            background: "linear-gradient(90deg, #c2410c 0%, #ff4500 65%, #fb923c 100%)",
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="flex h-[230px] items-center justify-center text-sm text-gray-500 dark:text-zinc-400">
                No categorized expenses yet
              </div>
            )}
          </Card>
        </motion.div>

        {/* Right column: alerts + quick actions + recent docs */}
        <motion.div
          {...fadeUp}
          transition={{ delay: 0.35 }}
          className="obsidian-no-css-transition space-y-4"
        >
          {data.lowStock?.length > 0 && (
            <Card className="border-amber-200 bg-amber-50/80 p-4 dark:border-amber-500/25 dark:bg-amber-500/[0.06]">
              <div className="mb-2.5 flex items-center gap-2">
                <AlertTriangle size={15} className="text-amber-600 dark:text-amber-400" />
                <h3 className="text-[13.5px] font-semibold text-amber-800 dark:text-amber-300">
                  Low stock alerts
                </h3>
              </div>
              <div className="space-y-1.5">
                {data.lowStock.slice(0, 3).map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between rounded-lg border border-amber-200/70 bg-white px-3 py-2 text-[12px] dark:border-white/[0.06] dark:bg-[#0d0a0a]/80"
                  >
                    <span className="font-medium text-gray-800 dark:text-zinc-200">{p.name}</span>
                    <span className="font-semibold text-amber-700 dark:text-amber-300 tabular-nums">
                      {Number(p.current_stock)} left
                    </span>
                  </div>
                ))}
              </div>
              <Link
                to="/app/inventory"
                className="mt-2.5 inline-flex items-center gap-1 text-[12px] font-semibold text-amber-700 hover:underline dark:text-amber-300"
              >
                View inventory <ArrowUpRight size={12} />
              </Link>
            </Card>
          )}

          {/* Quick actions */}
          <Card className="p-4">
            <h3 className="mb-3 text-[13.5px] font-semibold text-gray-900 dark:text-white">
              Quick actions
            </h3>
            <div className="grid grid-cols-2 gap-2">
              {[
                { label: "Upload doc", icon: Upload, to: "/app/documents" },
                { label: "Add invoice", icon: Receipt, to: "/app/invoices" },
                { label: "Add expense", icon: Wallet, to: "/app/expenses" },
                { label: "Analytics", icon: BarChart3, to: "/app/analytics" },
              ].map((a) => (
                <Link
                  key={a.label}
                  to={a.to}
                  className="flex items-center gap-2 rounded-[10px] border border-gray-200 bg-gray-50 px-3 py-2.5 text-[12.5px] font-medium text-gray-700 transition-all hover:border-orange-300 hover:bg-orange-50 hover:text-orange-700 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-200 dark:hover:border-orange-500/40 dark:hover:bg-orange-500/12 dark:hover:text-white"
                >
                  <a.icon size={14} className="text-orange-500 dark:text-orange-400" />
                  {a.label}
                </Link>
              ))}
            </div>
          </Card>

          {/* Recent documents */}
          <Card className="p-4">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-[13.5px] font-semibold text-gray-900 dark:text-white">
                Recent documents
              </h3>
              <Link
                to="/app/documents"
                className="text-[12px] font-medium text-orange-600 hover:text-orange-700 dark:text-orange-400 dark:hover:text-orange-300"
              >
                View all
              </Link>
            </div>
            {docs.length ? (
              <div className="space-y-1.5">
                {docs.map((d) => (
                  <Link
                    key={d.id}
                    to={`/app/documents/${d.id}`}
                    className="flex items-center gap-3 rounded-lg px-2 py-2 transition-colors hover:bg-gray-50 dark:hover:bg-white/[0.04]"
                  >
                    <FileText size={14} className="flex-shrink-0 text-orange-500 dark:text-orange-400" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12.5px] font-medium text-gray-800 dark:text-zinc-200">
                        {d.file_name}
                      </p>
                      <p className="text-[11px] text-gray-500 dark:text-zinc-400">
                        {DOC_TYPE_LABELS[d.doc_type] || d.doc_type || "Document"} · {formatFileSize(d.file_size)}
                      </p>
                    </div>
                    <Badge status={d.status} />
                  </Link>
                ))}
              </div>
            ) : (
              <p className="py-3 text-center text-[12.5px] text-gray-500 dark:text-zinc-400">
                No documents uploaded yet
              </p>
            )}
          </Card>
        </motion.div>
      </div>

      {/* Activity timeline */}
      <motion.div
        {...fadeUp}
        transition={{ delay: 0.4 }}
        className="obsidian-no-css-transition"
      >
        <Card className="p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-[15.5px] font-semibold tracking-[-0.015em] text-gray-900 dark:text-white">
                Recent activity
              </h3>
              <p className="text-[12px] text-gray-500 dark:text-zinc-400">
                Latest events across your workspace
              </p>
            </div>
            <Link
              to="/app/logs"
              className="inline-flex items-center gap-1 text-[12.5px] font-medium text-orange-600 hover:text-orange-700 dark:text-orange-400 dark:hover:text-orange-300"
            >
              Full log <ArrowUpRight size={13} />
            </Link>
          </div>
          {data.recentActivity?.length ? (
            <div className="relative">
              <div className="absolute bottom-2 left-[7px] top-2 w-px bg-gray-200 dark:bg-white/10" />
              <div className="space-y-4">
                {data.recentActivity.slice(0, 6).map((a, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.45 + i * 0.04 }}
                    className="obsidian-no-css-transition relative flex items-start gap-4 pl-1"
                  >
                    <span className="relative z-10 mt-1 h-3.5 w-3.5 flex-shrink-0 rounded-full border-2 border-white bg-orange-500 dark:border-[#120e0e]" />
                    <div className="min-w-0 flex-1">
                      <p className="text-[13.5px] font-medium text-gray-800 dark:text-zinc-200">
                        {a.action?.replace(/[._]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())}
                        {a.entity_type ? (
                          <span className="text-gray-500 dark:text-zinc-400"> · {a.entity_type}</span>
                        ) : null}
                      </p>
                      <p className="text-[12px] text-gray-500 dark:text-zinc-400">
                        {formatDateTime(a.created_at)}
                      </p>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          ) : (
            <p className="py-4 text-[13.5px] text-gray-500 dark:text-zinc-400">
              Activity will appear here as you use DocuScan.
            </p>
          )}
        </Card>
      </motion.div>
    </div>
  );
}
