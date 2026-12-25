import React, { useEffect, useState } from "react";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { useAuth } from "./lib/auth";

import Layout from "./components/Layout";
import Landing from "./pages/Landing";
import { LoginPage, RegisterPage } from "./pages/Auth";
import Onboarding from "./pages/Onboarding";
import Settings from "./pages/Settings";
import Dashboard from "./pages/Dashboard";
import Documents from "./pages/Documents";
import DocumentReview from "./pages/DocumentReview";
import Reconciliation from "./pages/Reconciliation";
import Analytics from "./pages/Analytics";
import Copilot from "./pages/Copilot";
import Logs from "./pages/Logs";
import {
  VendorsPage, InvoicesPage, ExpensesPage, SalesPage,
  InventoryPage, PaymentsPage, PurchasesPage,
} from "./pages/modules";
import { api } from "./lib/api";

function Spinner() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#f8f9fb] dark:bg-[#090707]">
      <div className="h-9 w-9 animate-spin rounded-full border-2 border-orange-500 border-t-transparent" />
    </div>
  );
}

function OnboardingGate({ children }) {
  const [state, setState] = useState("checking"); // checking | onboarded | needed
  const location = useLocation();

  useEffect(() => {
    let cancelled = false;
    api("/business")
      .then(async (res) => {
        if (cancelled) return;
        if (res.needsOnboarding || !res.data) {
          // Auto-provision a default workspace so users land on the dashboard directly.
          try {
            await api("/business/onboarding", {
              method: "POST",
              body: { name: "My Business", business_type: "Other", currency: "INR" },
            });
            if (!cancelled) setState("onboarded");
          } catch {
            if (!cancelled) setState("needed");
          }
        } else {
          setState("onboarded");
        }
      })
      .catch(() => {
        if (!cancelled) setState("needed");
      });
    const handler = () => setState("needed");
    window.addEventListener("docuscan:needs-onboarding", handler);
    return () => {
      cancelled = true;
      window.removeEventListener("docuscan:needs-onboarding", handler);
    };
  }, [location.pathname]);

  if (state === "checking") return <Spinner />;
  if (state === "needed") return <Onboarding />;
  return children;
}

function BackendDown() {
  const { refresh } = useAuth();
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-5 bg-[#f8f9fb] p-6 text-center dark:bg-[#090707]">
      <div className="relative max-w-md rounded-2xl border border-gray-200 bg-white p-8 shadow-sm dark:border-white/10 dark:bg-[#120e0e]">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 hidden h-px rounded-t-2xl dark:block"
          style={{
            background: "linear-gradient(90deg, transparent, rgba(255,107,43,0.7), transparent)",
          }}
        />
        <h1 className="text-xl font-semibold tracking-[-0.02em] text-gray-900 dark:text-white">
          Can’t reach the DocuScan server
        </h1>
        <p className="mt-2.5 text-sm leading-relaxed text-gray-500 dark:text-zinc-400">
          The API at <span className="font-medium text-gray-800 dark:text-zinc-200">{import.meta.env.VITE_API_URL || "http://localhost:5000"}</span> isn’t responding.
          Make sure the backend is running (<code className="text-orange-600 dark:text-orange-400">npm run dev</code> in <code className="text-gray-800 dark:text-zinc-200">backend/</code>).
        </p>
        <button
          onClick={refresh}
          className="obsidian-btn-primary mt-6 rounded-[10px] px-5 py-2.5 text-sm font-medium"
        >
          Retry connection
        </button>
      </div>
    </div>
  );
}

function RequireAuth({ children }) {
  const { loading, user, backendError } = useAuth();
  if (loading) return <Spinner />;
  if (backendError) return <BackendDown />;
  if (!user) return <Navigate to="/login" replace />;
  return <OnboardingGate>{children}</OnboardingGate>;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/signup" element={<RegisterPage />} />
        <Route path="/onboarding" element={<Navigate to="/app" replace />} />
        <Route
          path="/app"
          element={
            <RequireAuth>
              <Layout />
            </RequireAuth>
          }
        >
          <Route index element={<Dashboard />} />
          <Route path="copilot" element={<Copilot />} />
          <Route path="analytics" element={<Analytics />} />
          <Route path="logs" element={<Logs />} />
          <Route path="documents" element={<Documents />} />
          <Route path="documents/:id" element={<DocumentReview />} />
          <Route path="reconciliation" element={<Reconciliation />} />
          <Route path="invoices" element={<InvoicesPage />} />
          <Route path="vendors" element={<VendorsPage />} />
          <Route path="expenses" element={<ExpensesPage />} />
          <Route path="sales" element={<SalesPage />} />
          <Route path="inventory" element={<InventoryPage />} />
          <Route path="payments" element={<PaymentsPage />} />
          <Route path="purchases" element={<PurchasesPage />} />
          <Route path="settings" element={<Settings />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
