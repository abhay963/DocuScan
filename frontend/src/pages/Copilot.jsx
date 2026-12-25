import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, Send, User, Bot, Trash2, Loader2 } from "lucide-react";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar,
} from "recharts";
import { toast } from "react-toastify";

import { api } from "../lib/api";
import { useTheme } from "../lib/theme";
import { Button, Card, PageHeader } from "../components/ui";
import { formatCurrency } from "../lib/format";

const SUGGESTIONS = [
  "What were my total expenses this month?",
  "Which supplier charged me the most?",
  "Find duplicate invoices",
  "Which products have low stock?",
  "Compare this month's purchases with last month",
  "What is my outstanding payment total?",
];

function ChartBlock({ chart }) {
  const { isDark } = useTheme();
  const tooltipStyle = useMemo(
    () => ({
      borderRadius: 10,
      border: isDark ? "1px solid rgba(255, 69, 0, 0.35)" : "1px solid #e5e7eb",
      background: isDark ? "#120e0e" : "#ffffff",
      color: isDark ? "#f5f5f5" : "#111827",
      fontSize: 12,
    }),
    [isDark]
  );
  const gridStroke = isDark ? "rgba(255,255,255,0.06)" : "#e5e7eb";
  const tickColor = isDark ? "#a1a1aa" : "#6b7280";

  if (!chart?.labels?.length) return null;
  const data = chart.labels.map((label, i) => ({
    name: label,
    value: Number(chart.values?.[i]) || 0,
  }));

  return (
    <div className="mt-3 rounded-xl border border-gray-200 bg-gray-50 p-3 dark:border-white/10 dark:bg-[#090707]">
      {chart.title && (
        <p className="mb-2 text-[11.5px] font-semibold uppercase tracking-[0.1em] text-orange-600 dark:text-orange-400">
          {chart.title}
        </p>
      )}
      <ResponsiveContainer width="100%" height={200}>
        {chart.type === "line" || chart.type === "area" ? (
          <AreaChart data={data}>
            <defs>
              <linearGradient id="copArea" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#ff4500" stopOpacity={0.36} />
                <stop offset="100%" stopColor="#ff4500" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
            <XAxis dataKey="name" tick={{ fontSize: 10, fill: tickColor }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 10, fill: tickColor }} axisLine={false} tickLine={false} tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`} />
            <Tooltip contentStyle={tooltipStyle} formatter={(v) => formatCurrency(v)} />
            <Area type="monotone" dataKey="value" stroke="#f97316" fill="url(#copArea)" strokeWidth={2} />
          </AreaChart>
        ) : (
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
            <XAxis dataKey="name" tick={{ fontSize: 10, fill: tickColor }} angle={-20} textAnchor="end" height={50} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 10, fill: tickColor }} axisLine={false} tickLine={false} />
            <Tooltip
              contentStyle={tooltipStyle}
              formatter={(v) => formatCurrency(v)}
              cursor={{ fill: isDark ? "rgba(255,69,0,0.08)" : "rgba(249,115,22,0.08)" }}
            />
            <Bar dataKey="value" fill={chart.type === "pie" ? "#f97316" : "#ff4500"} radius={[6, 6, 0, 0]} />
          </BarChart>
        )}
      </ResponsiveContainer>
    </div>
  );
}

export default function Copilot() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [historyLoaded, setHistoryLoaded] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    api("/copilot/history")
      .then((res) => {
        setMessages(
          (res.data || []).map((m) => ({
            role: m.role,
            content: m.content,
            chart: null,
            created_at: m.created_at,
          }))
        );
      })
      .catch(() => {})
      .finally(() => setHistoryLoaded(true));
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  async function send(text) {
    const msg = (text ?? input).trim();
    if (!msg || loading) return;
    setInput("");
    setMessages((m) => [...m, { role: "user", content: msg }]);
    setLoading(true);
    try {
      const res = await api("/copilot/chat", { method: "POST", body: { message: msg } });
      setMessages((m) => [
        ...m,
        { role: "assistant", content: res.data.answer, chart: res.data.chart, toolCalls: res.data.toolCalls },
      ]);
    } catch (e) {
      toast.error(e.message);
      setMessages((m) => [...m, { role: "assistant", content: `Sorry, something went wrong: ${e.message}` }]);
    } finally {
      setLoading(false);
    }
  }

  async function clearHistory() {
    try {
      await api("/copilot/history", { method: "DELETE" });
      setMessages([]);
      toast.success("Chat cleared");
    } catch (e) {
      toast.error(e.message);
    }
  }

  return (
    <div className="mx-auto flex h-[calc(100vh-8rem)] max-w-4xl flex-col">
      <PageHeader
        title="AI Finance Copilot"
        subtitle="Ask questions about your business — answers are grounded in your real data"
        actions={
          messages.length > 0 ? (
            <Button variant="secondary" size="sm" onClick={clearHistory}>
              <Trash2 size={14} /> Clear chat
            </Button>
          ) : null
        }
      />

      {/* Messages */}
      <Card className="flex flex-1 flex-col overflow-hidden">
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {!historyLoaded ? (
            <div className="flex justify-center py-16">
              <Loader2 className="animate-spin text-orange-500" />
            </div>
          ) : messages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <div
                className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl text-white"
                style={{
                  background: "linear-gradient(135deg, #ff4d1a 0%, #d93000 100%)",
                  boxShadow: "inset 0 1px 0 rgba(255,244,235,0.4), 0 12px 30px -10px rgba(255,69,0,0.55)",
                }}
              >
                <Sparkles size={24} />
              </div>
              <h3 className="text-[19px] font-semibold tracking-[-0.02em] text-gray-900 dark:text-white">
                How can I help with your business?
              </h3>
              <p className="mt-1.5 max-w-md text-[13.5px] text-gray-500 dark:text-zinc-400">
                I can analyze expenses, compare periods, find duplicates, check stock and more.
              </p>
              <div className="mt-6 flex max-w-xl flex-wrap justify-center gap-2">
                {SUGGESTIONS.map((s) => (
                  <button
                    type="button"
                    key={s}
                    onClick={() => send(s)}
                    className="rounded-full border border-orange-200 bg-orange-50 px-3.5 py-1.5 text-[12px] font-medium text-orange-700 transition-all hover:border-orange-300 hover:bg-orange-100 dark:border-orange-500/25 dark:bg-orange-500/10 dark:text-orange-200 dark:hover:border-orange-500/50 dark:hover:bg-orange-500/20 dark:hover:text-white"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <AnimatePresence initial={false}>
              {messages.map((m, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`obsidian-no-css-transition flex gap-3 ${m.role === "user" ? "flex-row-reverse" : ""}`}
                >
                  <div
                    className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-xl ${
                      m.role === "user"
                        ? "border border-gray-200 bg-gray-900 text-white dark:border-white/10 dark:bg-white/[0.1]"
                        : "text-white"
                    }`}
                    style={
                      m.role === "assistant"
                        ? {
                            background: "linear-gradient(135deg, #ff4d1a 0%, #d93000 100%)",
                            boxShadow: "inset 0 1px 0 rgba(255,244,235,0.35)",
                          }
                        : undefined
                    }
                  >
                    {m.role === "user" ? <User size={14} /> : <Bot size={14} />}
                  </div>
                  <div className={`max-w-[82%] ${m.role === "user" ? "text-right" : ""}`}>
                    <div
                      className={`inline-block rounded-2xl px-4 py-3 text-left text-[13.5px] leading-relaxed ${
                        m.role === "user"
                          ? "rounded-tr-sm bg-gray-900 text-white dark:border dark:border-white/10 dark:bg-white/[0.08]"
                          : "rounded-tl-sm border border-gray-200 bg-gray-50 text-gray-800 dark:border-orange-500/22 dark:bg-[#1a110e] dark:text-zinc-200"
                      }`}
                    >
                      <p className="whitespace-pre-wrap">{m.content}</p>
                      {m.role === "assistant" && <ChartBlock chart={m.chart} />}
                      {m.role === "assistant" && m.toolCalls?.length > 0 && (
                        <p className="mt-2 text-[10.5px] font-medium text-orange-600 dark:text-orange-400">
                          Sources: {m.toolCalls.map((t) => t.tool).join(", ")}
                        </p>
                      )}
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          )}

          {loading && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="obsidian-no-css-transition flex gap-3">
              <div
                className="flex h-8 w-8 items-center justify-center rounded-xl text-white"
                style={{ background: "linear-gradient(135deg, #ff4d1a 0%, #d93000 100%)" }}
              >
                <Bot size={14} />
              </div>
              <div className="flex items-center gap-2 rounded-2xl rounded-tl-sm border border-gray-200 bg-gray-50 px-4 py-3 dark:border-orange-500/22 dark:bg-[#1a110e]">
                <Loader2 size={14} className="animate-spin text-orange-500" />
                <span className="text-[12.5px] text-gray-600 dark:text-zinc-400">
                  Analyzing your business data...
                </span>
              </div>
            </motion.div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Input */}
        <div className="border-t border-gray-200 bg-gray-50 p-4 dark:border-white/10 dark:bg-[#0d0a0a]">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              send();
            }}
            className="flex gap-2.5"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about expenses, vendors, invoices, stock..."
              className="flex-1 rounded-[10px] border border-gray-200 bg-white px-4 py-2.5 text-[13.5px] text-gray-900 placeholder:text-gray-400 dark:border-white/10 dark:bg-white/[0.04] dark:text-white dark:placeholder:text-zinc-500"
              disabled={loading}
            />
            <Button type="submit" disabled={!input.trim() || loading} aria-label="Send message">
              <Send size={15} />
            </Button>
          </form>
          <p className="mt-2 text-center text-[11px] text-gray-500 dark:text-zinc-400">
            Answers are generated from your business records via secure analytics tools — never arbitrary queries.
          </p>
        </div>
      </Card>
    </div>
  );
}
