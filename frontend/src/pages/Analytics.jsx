import React, { useEffect, useMemo, useState } from "react";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, PieChart, Pie, Cell, Legend,
} from "recharts";
import { Download, BarChart3 } from "lucide-react";
import { toast } from "react-toastify";

import { api, apiBlob } from "../lib/api";
import { useTheme } from "../lib/theme";
import { Button, Card, PageHeader, Select, Skeleton } from "../components/ui";
import { formatCurrency } from "../lib/format";

const COLORS = ["#ff4500", "#10b981", "#f59e0b", "#fb923c", "#38bdf8", "#f43f5e", "#14b8a6", "#94a3b8"];
const REPORTS = [
  { type: "invoices", label: "Invoices" },
  { type: "expenses", label: "Expenses" },
  { type: "sales", label: "Sales" },
  { type: "vendors", label: "Vendors" },
  { type: "products", label: "Products" },
  { type: "payments", label: "Payments" },
];

export default function Analytics() {
  const { isDark } = useTheme();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [months, setMonths] = useState(12);

  useEffect(() => {
    setLoading(true);
    api("/analytics/dashboard")
      .then((r) => setData(r.data))
      .catch((e) => toast.error(e.message))
      .finally(() => setLoading(false));
  }, []);

  const monthly = useMemo(() => data?.monthly || [], [data]);
  const visibleMonthly = useMemo(() => monthly.slice(-months), [monthly, months]);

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

  async function exportReport(type) {
    try {
      const blob = await apiBlob(`/analytics/report/${type}.csv`);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${type}-${Date.now()}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      toast.error(e.message);
    }
  }

  return (
    <div>
      <PageHeader
        title="Analytics"
        subtitle="Explore performance across revenue, spend, vendors and inventory"
        actions={
          <Select value={months} onChange={(e) => setMonths(Number(e.target.value))} className="w-36">
            <option value={6}>6 months</option>
            <option value={12}>12 months</option>
            <option value={24}>24 months</option>
          </Select>
        }
      />

      {/* Export bar */}
      <Card className="mb-6 flex flex-wrap items-center gap-2 p-4">
        <span className="mr-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-orange-600 dark:text-orange-400">
          <Download size={13} /> Export reports
        </span>
        {REPORTS.map((r) => (
          <Button key={r.type} variant="secondary" size="sm" onClick={() => exportReport(r.type)}>
            {r.label} CSV
          </Button>
        ))}
      </Card>

      {loading ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-80" />)}
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {/* Revenue vs expense trend */}
          <Card className="p-5 lg:col-span-2">
            <h3 className="mb-1 text-[16px] font-semibold tracking-[-0.015em] text-gray-900 dark:text-white">
              Revenue vs Expenses trend
            </h3>
            <p className="mb-4 text-[12px] text-gray-500 dark:text-zinc-400">
              Monthly totals from your records
            </p>
            {visibleMonthly.length ? (
              <ResponsiveContainer width="100%" height={320}>
                <AreaChart data={visibleMonthly} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                  <defs>
                    <linearGradient id="aRev" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#10b981" stopOpacity={isDark ? 0.34 : 0.24} />
                      <stop offset="100%" stopColor="#10b981" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="aExp" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#ff4500" stopOpacity={isDark ? 0.36 : 0.22} />
                      <stop offset="100%" stopColor="#ff4500" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                  <XAxis dataKey="month" tick={axisTick} tickLine={false} axisLine={false} />
                  <YAxis tick={axisTick} tickLine={false} axisLine={false} tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`} />
                  <Tooltip
                    contentStyle={tooltipStyle}
                    formatter={(v, n) => [formatCurrency(v), n === "revenue" ? "Revenue" : "Expenses"]}
                  />
                  <Legend wrapperStyle={{ fontSize: 12, color: isDark ? "#a1a1aa" : "#4b5563" }} />
                  <Area type="monotone" dataKey="revenue" name="Revenue" stroke="#10b981" strokeWidth={2.2} fill="url(#aRev)" />
                  <Area type="monotone" dataKey="expenses" name="Expenses" stroke="#f97316" strokeWidth={2.2} fill="url(#aExp)" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-[320px] items-center justify-center text-sm text-gray-500 dark:text-zinc-400">
                <BarChart3 className="mr-2 text-orange-500" size={18} /> Add sales and expense records to see trends
              </div>
            )}
          </Card>

          {/* Vendor spend */}
          <Card className="p-5">
            <h3 className="mb-4 text-[16px] font-semibold tracking-[-0.015em] text-gray-900 dark:text-white">
              Vendor-wise spending
            </h3>
            {data?.vendorSpend?.length ? (
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={data.vendorSpend} layout="vertical" margin={{ left: 10, right: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} horizontal={false} />
                  <XAxis type="number" hide />
                  <YAxis
                    type="category"
                    dataKey="vendor"
                    width={100}
                    tick={{ fontSize: 10.5, fill: isDark ? "#a1a1aa" : "#4b5563" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={tooltipStyle}
                    formatter={(v) => formatCurrency(v)}
                    cursor={{ fill: barCursor }}
                  />
                  <Bar dataKey="total" fill="#ff4500" radius={[0, 6, 6, 0]} barSize={18}>
                    {data.vendorSpend.map((_, i) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <p className="py-16 text-center text-sm text-gray-500 dark:text-zinc-400">
                No vendor expense data
              </p>
            )}
          </Card>

          {/* Category spend */}
          <Card className="p-5">
            <h3 className="mb-4 text-[16px] font-semibold tracking-[-0.015em] text-gray-900 dark:text-white">
              Category-wise spending
            </h3>
            {data?.categorySpend?.length ? (
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie data={data.categorySpend} dataKey="total" nameKey="category" innerRadius={55} outerRadius={90} paddingAngle={3} strokeWidth={0}>
                    {data.categorySpend.map((_, i) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} formatter={(v) => formatCurrency(v)} />
                  <Legend iconSize={10} wrapperStyle={{ fontSize: 11.5, color: isDark ? "#a1a1aa" : "#4b5563" }} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <p className="py-16 text-center text-sm text-gray-500 dark:text-zinc-400">
                No categorized expenses
              </p>
            )}
          </Card>

          {/* Invoice status */}
          <Card className="p-5 lg:col-span-2">
            <h3 className="mb-4 text-[16px] font-semibold tracking-[-0.015em] text-gray-900 dark:text-white">
              Invoice value by status
            </h3>
            {data?.invoiceStatus?.length ? (
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={data.invoiceStatus}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                  <XAxis dataKey="status" tick={{ fontSize: 11, fill: isDark ? "#a1a1aa" : "#4b5563" }} tickLine={false} axisLine={false} />
                  <YAxis tick={axisTick} tickLine={false} axisLine={false} tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`} />
                  <Tooltip
                    contentStyle={tooltipStyle}
                    formatter={(v) => formatCurrency(v)}
                    cursor={{ fill: barCursor }}
                  />
                  <Bar dataKey="total" radius={[6, 6, 0, 0]} barSize={36}>
                    {data.invoiceStatus.map((_, i) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <p className="py-10 text-center text-sm text-gray-500 dark:text-zinc-400">
                No invoices yet
              </p>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
