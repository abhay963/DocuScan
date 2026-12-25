import React, { useEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  LayoutDashboard, FileText, FileUp, Users, Receipt, ShoppingCart,
  Package, Wallet, ArrowLeftRight, BarChart3, Sparkles, Settings,
  Menu, X, Landmark, Search, Bell, ChevronDown, LogOut, Building2,
  AlertTriangle, FileWarning, ScrollText, Sun, Moon,
} from "lucide-react";

import { useAuth } from "../lib/auth";
import { useTheme } from "../lib/theme";
import { api } from "../lib/api";
import { BrandMark } from "./obsidian/BrandMark";
import UploadDock from "./UploadDock";

const NAV = [
  {
    section: "Overview",
    items: [
      { to: "/app", label: "Dashboard", icon: LayoutDashboard, end: true },
      { to: "/app/copilot", label: "AI Copilot", icon: Sparkles },
      { to: "/app/analytics", label: "Analytics", icon: BarChart3 },
      { to: "/app/logs", label: "Activity Logs", icon: ScrollText },
    ],
  },
  {
    section: "Documents",
    items: [
      { to: "/app/documents", label: "Documents", icon: FileText },
      { to: "/app/reconciliation", label: "Reconciliation", icon: ArrowLeftRight },
    ],
  },
  {
    section: "Finance",
    items: [
      { to: "/app/invoices", label: "Invoices", icon: Receipt },
      { to: "/app/vendors", label: "Vendors", icon: Users },
      { to: "/app/expenses", label: "Expenses", icon: Wallet },
      { to: "/app/sales", label: "Sales", icon: ShoppingCart },
      { to: "/app/payments", label: "Payments", icon: Landmark },
    ],
  },
  {
    section: "Operations",
    items: [
      { to: "/app/inventory", label: "Inventory", icon: Package },
      { to: "/app/purchases", label: "Purchases", icon: FileUp },
      { to: "/app/settings", label: "Settings", icon: Settings },
    ],
  },
];

function NavItems({ onNavigate }) {
  return (
    <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-5" aria-label="Workspace navigation">
      {NAV.map((group) => (
        <div key={group.section}>
          <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-gray-400 dark:text-zinc-500">
            {group.section}
          </p>
          <div className="space-y-1">
            {group.items.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                onClick={onNavigate}
                className={({ isActive }) =>
                  `group relative flex items-center gap-3 rounded-[10px] px-3 py-2.5 text-[13.5px] font-medium transition-all ${
                    isActive
                      ? "border border-orange-500/25 bg-orange-50 text-orange-700 shadow-[inset_2px_0_0_#f97316] dark:border-[#ff4500]/30 dark:bg-[#ff4500]/12 dark:text-white dark:shadow-[inset_2px_0_0_#ff4500,0_0_24px_-14px_rgba(255,69,0,0.65)]"
                      : "border border-transparent text-gray-600 hover:bg-gray-100 hover:text-gray-900 dark:text-zinc-400 dark:hover:bg-white/[0.05] dark:hover:text-white"
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      size={16}
                      strokeWidth={isActive ? 2 : 1.75}
                      className={
                        isActive
                          ? "text-orange-600 dark:text-[#ff6b2b]"
                          : "text-gray-400 group-hover:text-gray-700 dark:text-zinc-500 dark:group-hover:text-zinc-200"
                      }
                    />
                    <span className="truncate">{label}</span>
                  </>
                )}
              </NavLink>
            ))}
          </div>
        </div>
      ))}
    </nav>
  );
}

const SEARCH_TARGETS = [
  { prefix: "invoice", to: "/app/invoices", label: "Invoices" },
  { prefix: "vendor", to: "/app/vendors", label: "Vendors" },
  { prefix: "expense", to: "/app/expenses", label: "Expenses" },
  { prefix: "sale", to: "/app/sales", label: "Sales" },
  { prefix: "product", to: "/app/inventory", label: "Inventory" },
  { prefix: "payment", to: "/app/payments", label: "Payments" },
  { prefix: "document", to: "/app/documents", label: "Documents" },
];

function Topbar() {
  const { user, logout } = useAuth();
  const { isDark, toggle } = useTheme();
  const navigate = useNavigate();
  const [biz, setBiz] = useState(null);
  const [query, setQuery] = useState("");
  const [, setSearchFocus] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const searchRef = useRef(null);
  const notifRef = useRef(null);
  const profileRef = useRef(null);

  useEffect(() => {
    api("/business").then((r) => setBiz(r.data)).catch(() => {});
    Promise.allSettled([
      api("/documents", { params: { status: "needs_review", limit: 5 } }),
      api("/reconciliation", { params: {} }),
    ]).then(([docs, recon]) => {
      const items = [];
      if (docs.status === "fulfilled") {
        for (const d of docs.value.data || []) {
          items.push({
            icon: FileWarning,
            text: `${d.file_name} needs review`,
            to: `/app/documents/${d.id}`,
            tone: "text-amber-500 dark:text-amber-400",
          });
        }
      }
      if (recon.status === "fulfilled") {
        for (const r of (recon.value.data || []).filter((x) => x.status !== "PASSED").slice(0, 4)) {
          items.push({
            icon: AlertTriangle,
            text: `${r.check_type?.replace(/_/g, " ")} — ${r.status.toLowerCase().replace(/_/g, " ")}`,
            to: "/app/reconciliation",
            tone: r.status === "FAILED"
              ? "text-rose-500 dark:text-rose-400"
              : "text-amber-500 dark:text-amber-400",
          });
        }
      }
      setNotifications(items.slice(0, 8));
    });
  }, []);

  useEffect(() => {
    const handler = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) setSearchFocus(false);
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  function runSearch(e) {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    const lower = q.toLowerCase();
    const target = SEARCH_TARGETS.find((t) => lower.startsWith(t.prefix));
    if (target) {
      navigate(`${target.to}?q=${encodeURIComponent(q.split(/\s+/).slice(1).join(" ") || q)}`);
    } else {
      navigate(`/app/invoices?q=${encodeURIComponent(q)}`);
    }
    setQuery("");
    setSearchFocus(false);
  }

  const unreadCount = notifications.length;

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-gray-200 bg-white/90 px-4 backdrop-blur-xl dark:border-white/10 dark:bg-[#0d0a0a]/85 sm:px-6">
      {/* Subtle ember bottom shimmer (dark mode only) */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-[-1px] hidden h-px opacity-45 dark:block"
        style={{
          background:
            "linear-gradient(90deg, transparent, rgba(255,69,0,0.4) 35%, rgba(255,244,235,0.22) 50%, rgba(255,69,0,0.4) 65%, transparent)",
        }}
      />

      {/* Mobile menu button */}
      <button
        type="button"
        aria-label="Toggle sidebar menu"
        className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] border border-gray-200 bg-gray-100 text-gray-700 hover:bg-gray-200 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-300 dark:hover:bg-white/[0.08] dark:hover:text-white lg:hidden"
        onClick={() => window.dispatchEvent(new CustomEvent("docuscan:toggle-sidebar"))}
      >
        <Menu size={18} />
      </button>

      {/* Workspace identity */}
      <div className="hidden shrink-0 items-center gap-2.5 md:flex">
        <div className="flex h-9 w-9 items-center justify-center rounded-[10px] border border-orange-200 bg-orange-50 text-orange-600 dark:border-[#ff4500]/30 dark:bg-[#ff4500]/12 dark:text-orange-400">
          <Building2 size={16} />
        </div>
        <div className="leading-tight">
          <p className="text-[13.5px] font-semibold tracking-[-0.01em] text-gray-900 dark:text-white">
            {biz?.name || "My Business"}
          </p>
          <p className="text-[11px] font-medium text-gray-500 dark:text-zinc-400">
            {biz?.business_code || "Workspace"}
          </p>
        </div>
      </div>

      {/* Search Bar */}
      <form onSubmit={runSearch} className="relative mx-auto w-full max-w-md" ref={searchRef}>
        <Search
          size={15}
          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 dark:text-zinc-500"
        />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => setSearchFocus(true)}
          placeholder="Search invoices, vendors, expenses…"
          className="w-full rounded-[10px] border border-gray-200 bg-gray-100 py-2 pl-10 pr-12 text-[13.5px] text-gray-900 placeholder:text-gray-400 focus:bg-white dark:border-white/10 dark:bg-white/[0.04] dark:text-white dark:placeholder:text-zinc-500 dark:focus:bg-white/[0.06]"
        />
        <kbd className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 rounded-md border border-gray-200 bg-white px-1.5 py-0.5 text-[10px] font-semibold text-gray-400 dark:border-white/10 dark:bg-white/[0.05] dark:text-zinc-400 sm:block">
          ↵
        </kbd>
      </form>

      {/* Right actions: Theme Toggle + Notifications + Profile */}
      <div className="flex shrink-0 items-center gap-2">
        {/* Global Sun / Moon Theme Toggle */}
        <button
          type="button"
          onClick={toggle}
          aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
          title={isDark ? "Switch to light mode" : "Switch to dark mode"}
          className="flex h-9 w-9 items-center justify-center rounded-[10px] border border-gray-200 bg-gray-100 text-gray-700 hover:border-orange-300 hover:bg-orange-50 hover:text-orange-600 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-300 dark:hover:border-orange-500/40 dark:hover:bg-white/[0.08] dark:hover:text-orange-400"
        >
          <motion.span
            key={isDark ? "sun" : "moon"}
            initial={{ rotate: -55, opacity: 0, scale: 0.7 }}
            animate={{ rotate: 0, opacity: 1, scale: 1 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="obsidian-no-css-transition block"
          >
            {isDark ? <Sun size={16} /> : <Moon size={16} />}
          </motion.span>
        </button>

        {/* Notifications */}
        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={() => setNotifOpen((o) => !o)}
            className="relative flex h-9 w-9 items-center justify-center rounded-[10px] border border-gray-200 bg-gray-100 text-gray-700 hover:bg-gray-200 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-300 dark:hover:border-white/20 dark:hover:bg-white/[0.08] dark:hover:text-white"
            aria-label="Notifications"
          >
            <Bell size={16} />
            {unreadCount > 0 && (
              <span
                className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-orange-500 px-1 text-[9.5px] font-bold text-white"
                style={{ boxShadow: "0 0 10px rgba(249,115,22,0.6)" }}
              >
                {unreadCount}
              </span>
            )}
          </button>

          <AnimatePresence>
            {notifOpen && (
              <motion.div
                initial={{ opacity: 0, y: 6, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 4, scale: 0.98 }}
                transition={{ duration: 0.16 }}
                className="obsidian-no-css-transition absolute right-0 mt-2 w-80 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xl dark:border-white/10 dark:bg-[#120e0e]/95 dark:shadow-[0_24px_60px_-16px_rgba(0,0,0,0.9)] dark:backdrop-blur-xl"
              >
                <p className="border-b border-gray-100 px-4 py-3 text-[10.5px] font-semibold uppercase tracking-[0.16em] text-orange-600 dark:border-white/10 dark:text-orange-400">
                  Needs attention
                </p>
                <div className="max-h-80 divide-y divide-gray-100 overflow-y-auto dark:divide-white/[0.06]">
                  {notifications.length === 0 ? (
                    <p className="px-4 py-7 text-center text-[13px] text-gray-500 dark:text-zinc-400">
                      All clear — nothing needs review.
                    </p>
                  ) : (
                    notifications.map((n, i) => (
                      <button
                        type="button"
                        key={i}
                        onClick={() => {
                          setNotifOpen(false);
                          navigate(n.to);
                        }}
                        className="flex w-full items-start gap-3 px-4 py-3 text-left hover:bg-gray-50 dark:hover:bg-white/[0.04]"
                      >
                        <n.icon size={15} className={`mt-0.5 flex-shrink-0 ${n.tone}`} />
                        <span className="text-[12.5px] font-medium leading-snug text-gray-700 dark:text-zinc-200">
                          {n.text}
                        </span>
                      </button>
                    ))
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Profile menu */}
        <div className="relative" ref={profileRef}>
          <button
            type="button"
            onClick={() => setProfileOpen((o) => !o)}
            className="flex items-center gap-2 rounded-[10px] border border-gray-200 bg-gray-100 p-1 pr-2 hover:bg-gray-200 dark:border-white/10 dark:bg-white/[0.04] dark:hover:border-white/20 dark:hover:bg-white/[0.08]"
            aria-label="Account menu"
          >
            <div
              className="flex h-7 w-7 items-center justify-center rounded-[8px] text-[11.5px] font-semibold text-white"
              style={{
                background: "linear-gradient(135deg, #ff4d1a 0%, #d93000 100%)",
                boxShadow: "inset 0 1px 0 rgba(255,244,235,0.35)",
              }}
            >
              {(user?.name || user?.email || "U").slice(0, 1).toUpperCase()}
            </div>
            <ChevronDown
              size={13}
              className={`hidden text-gray-500 transition-transform dark:text-zinc-400 sm:block ${profileOpen ? "rotate-180" : ""}`}
            />
          </button>

          <AnimatePresence>
            {profileOpen && (
              <motion.div
                initial={{ opacity: 0, y: 6, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 4, scale: 0.98 }}
                transition={{ duration: 0.16 }}
                className="obsidian-no-css-transition absolute right-0 mt-2 w-56 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xl dark:border-white/10 dark:bg-[#120e0e]/95 dark:shadow-[0_24px_60px_-16px_rgba(0,0,0,0.9)] dark:backdrop-blur-xl"
              >
                <div className="border-b border-gray-100 px-4 py-3 dark:border-white/10">
                  <p className="truncate text-[13.5px] font-semibold text-gray-900 dark:text-white">
                    {user?.name || "Account"}
                  </p>
                  <p className="truncate text-[12px] text-gray-500 dark:text-zinc-400">
                    {user?.email}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    navigate("/app/settings");
                  }}
                  className="flex w-full items-center gap-2.5 px-4 py-2.5 text-[13.5px] font-medium text-gray-700 hover:bg-gray-50 dark:text-zinc-300 dark:hover:bg-white/[0.05] dark:hover:text-white"
                >
                  <Settings size={15} /> Settings
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await logout();
                    navigate("/");
                  }}
                  className="flex w-full items-center gap-2.5 border-t border-gray-100 px-4 py-2.5 text-[13.5px] font-medium text-rose-600 hover:bg-rose-50 dark:border-white/[0.06] dark:text-rose-300 dark:hover:bg-rose-500/10 dark:hover:text-rose-200"
                >
                  <LogOut size={15} /> Sign out
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  );
}

export default function Layout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const handler = () => setMobileOpen((o) => !o);
    window.addEventListener("docuscan:toggle-sidebar", handler);
    return () => window.removeEventListener("docuscan:toggle-sidebar", handler);
  }, []);

  return (
    <div className="relative flex min-h-screen bg-[#f8f9fb] text-gray-900 dark:bg-[#090707] dark:text-white">
      {/* Subtle dark-mode ambient ember glow */}
      <div
        aria-hidden
        className="pointer-events-none fixed right-[-12%] top-[-18%] z-0 hidden h-[520px] w-[520px] rounded-full opacity-[0.11] blur-[150px] dark:block"
        style={{ background: "radial-gradient(circle, #ff4500 0%, #4a1200 58%, transparent 80%)" }}
      />

      {/* Sidebar — desktop */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-gray-200 bg-white dark:border-white/10 dark:bg-[#0d0a0a] lg:flex">
        <div className="flex h-16 items-center border-b border-gray-200 px-5 dark:border-white/10">
          <Link to="/" className="flex items-center gap-2 focus-visible:outline-none">
            <BrandMark size="sm" tone="auto" />
          </Link>
        </div>
        <NavItems />
        <div className="border-t border-gray-200 p-3.5 dark:border-white/10">
          <div className="flex items-center gap-3 rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 dark:border-white/[0.08] dark:bg-white/[0.03]">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-orange-200 bg-orange-50 text-[12px] font-semibold text-orange-600 dark:border-[#ff4500]/30 dark:bg-[#ff4500]/12 dark:text-orange-400">
              {(user?.name || user?.email || "U").slice(0, 1).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[12.5px] font-semibold text-gray-900 dark:text-white">
                {user?.name || "Workspace User"}
              </p>
              <button
                type="button"
                onClick={async () => {
                  await logout();
                  navigate("/");
                }}
                className="text-[11px] font-medium text-gray-500 transition-colors hover:text-orange-600 dark:text-zinc-400 dark:hover:text-orange-400"
              >
                Sign out
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile sidebar drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-40 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="obsidian-no-css-transition absolute inset-0 bg-black/60 backdrop-blur-sm dark:bg-black/75"
              onClick={() => setMobileOpen(false)}
            />
            <motion.aside
              initial={{ x: -290 }}
              animate={{ x: 0 }}
              exit={{ x: -290 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="obsidian-no-css-transition absolute inset-y-0 left-0 flex w-72 flex-col border-r border-gray-200 bg-white shadow-2xl dark:border-white/10 dark:bg-[#0d0a0a]"
            >
              <div className="flex h-16 items-center justify-between border-b border-gray-200 px-5 dark:border-white/10">
                <Link to="/" onClick={() => setMobileOpen(false)}>
                  <BrandMark size="sm" tone="auto" />
                </Link>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close sidebar"
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-gray-200 bg-gray-100 text-gray-600 hover:text-gray-900 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-300 dark:hover:text-white"
                >
                  <X size={16} />
                </button>
              </div>
              <NavItems onNavigate={() => setMobileOpen(false)} />
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main content area */}
      <div className="relative z-10 flex min-h-screen flex-1 flex-col lg:pl-64">
        <Topbar />
        <main className="page-enter flex-1 p-4 sm:p-6 lg:p-8" key={location.pathname}>
          <Outlet />
        </main>
        <UploadDock />
      </div>
    </div>
  );
}
