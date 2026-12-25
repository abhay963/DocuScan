import React, { useEffect, useMemo, useState } from "react";
import CrudPage from "../components/CrudPage";
import { api } from "../lib/api";
import { Badge } from "../components/ui";
import { formatCurrency, formatDate } from "../lib/format";

const STATUSES = {
  invoice: ["draft", "pending", "paid", "partial", "overdue", "cancelled"],
  expense_payment: ["pending", "completed", "failed", "refunded"],
  po: ["draft", "open", "partial", "received", "cancelled"],
  sale: ["completed", "pending", "cancelled", "refunded"],
};

function statusOptions(list) {
  return list.map((s) => ({ value: s, label: s }));
}

function useVendors() {
  const [vendors, setVendors] = useState([]);
  useEffect(() => {
    api("/vendors", { params: { limit: 200 } })
      .then((r) => setVendors(r.data || []))
      .catch(() => {});
  }, []);
  return vendors;
}

function vendorOptions(vendors) {
  return vendors.map((v) => ({ value: v.id, label: v.name }));
}

/* ---------------- VENDORS ---------------- */
export function VendorsPage() {
  return (
    <CrudPage
      config={{
        title: "Vendors",
        subtitle: "Suppliers and parties you buy from",
        endpoint: "/vendors",
        createLabel: "Add vendor",
        searchPlaceholder: "Search name or GSTIN...",
        exportType: "vendors",
        emptyTitle: "No vendors yet",
        emptyDesc: "Add suppliers manually or confirm extracted documents to auto-create vendors.",
        columns: [
          { key: "name", label: "Name", render: (r) => <span className="font-medium text-gray-900 dark:text-white">{r.name}</span> },
          { key: "gstin", label: "GSTIN", render: (r) => <span className="font-mono text-[12.5px] text-gray-600 dark:text-zinc-300">{r.gstin || "—"}</span> },
          {
            key: "contact",
            label: "Contact",
            render: (r) => {
              const c = typeof r.contact === "string" ? JSON.parse(r.contact || "{}") : r.contact || {};
              return <span className="text-gray-500 dark:text-zinc-400">{c.phone || c.email || "—"}</span>;
            },
          },
          { key: "created_at", label: "Added", render: (r) => <span className="text-gray-500 dark:text-zinc-400">{formatDate(r.created_at)}</span> },
        ],
        fields: [
          { name: "name", label: "Vendor name", required: true },
          { name: "gstin", label: "GSTIN" },
          { name: "contact", label: 'Contact (JSON, e.g. {"phone":"..."})', type: "textarea" },
        ],
      }}
    />
  );
}

/* ---------------- INVOICES ---------------- */
export function InvoicesPage() {
  const vendors = useVendors();
  const config = useMemo(() => ({
    title: "Invoices",
    subtitle: "Vendor invoices, bills and payables",
    endpoint: "/invoices",
    createLabel: "Add invoice",
    searchPlaceholder: "Search invoice # or vendor...",
    dateField: "invoice_date",
    exportType: "invoices",
    emptyTitle: "No invoices yet",
    emptyDesc: "Upload invoice PDFs or add records manually. Confirmed documents create invoices automatically.",
    columns: [
      { key: "invoice_number", label: "Invoice #", render: (r) => <span className="font-medium text-gray-900 dark:text-white">{r.invoice_number || "—"}</span> },
      { key: "vendor_name", label: "Vendor", render: (r) => r.vendor_name || "—" },
      { key: "invoice_date", label: "Date", render: (r) => <span className="text-gray-500 dark:text-zinc-400">{formatDate(r.invoice_date)}</span> },
      { key: "total", label: "Total", className: "text-right tabular-nums text-gray-900 dark:text-white font-medium", render: (r) => formatCurrency(r.total, r.currency) },
      { key: "status", label: "Status", render: (r) => <Badge status={r.status} /> },
      { key: "source", label: "Source", render: (r) => <span className="text-xs text-gray-500 dark:text-zinc-400">{r.source}</span> },
    ],
    fields: [
      { name: "invoice_number", label: "Invoice number" },
      { name: "vendor_id", label: "Vendor", type: "select", options: vendorOptions(vendors) },
      { name: "vendor_name", label: "Vendor name (if not in list)" },
      { name: "invoice_date", label: "Invoice date", type: "date" },
      { name: "due_date", label: "Due date", type: "date" },
      { name: "subtotal", label: "Subtotal", type: "number", step: "0.01" },
      { name: "tax_amount", label: "Tax", type: "number", step: "0.01" },
      { name: "total", label: "Total", type: "number", step: "0.01" },
      { name: "currency", label: "Currency" },
      { name: "status", label: "Status", type: "select", options: statusOptions(STATUSES.invoice) },
    ],
  }), [vendors]);
  return <CrudPage config={config} />;
}

/* ---------------- EXPENSES ---------------- */
export function ExpensesPage() {
  const vendors = useVendors();
  const categories = ["Rent", "Utilities", "Salaries", "Raw Materials", "Logistics", "Marketing", "Software", "Travel", "Office Supplies", "Other"];
  const config = useMemo(() => ({
    title: "Expenses",
    subtitle: "Track and categorize business spending",
    endpoint: "/expenses",
    createLabel: "Add expense",
    searchPlaceholder: "Search description, vendor, category...",
    dateField: "expense_date",
    exportType: "expenses",
    emptyTitle: "No expenses recorded",
    emptyDesc: "Add expenses manually or confirm receipt documents to auto-record them.",
    columns: [
      { key: "expense_date", label: "Date", render: (r) => <span className="text-gray-500 dark:text-zinc-400">{formatDate(r.expense_date)}</span> },
      { key: "category", label: "Category", render: (r) => <Badge status={r.category ? "processing" : "draft"}>{r.category || "Uncategorized"}</Badge> },
      { key: "description", label: "Description", render: (r) => <span className="block max-w-[220px] truncate text-gray-900 dark:text-white">{r.description || r.vendor_name || "—"}</span> },
      { key: "vendor_name", label: "Vendor", render: (r) => r.vendor_name || "—" },
      { key: "amount", label: "Amount", className: "text-right tabular-nums text-gray-900 dark:text-white font-medium", render: (r) => formatCurrency(r.amount) },
      { key: "payment_method", label: "Method", render: (r) => <span className="text-gray-500 dark:text-zinc-400">{r.payment_method || "—"}</span> },
    ],
    fields: [
      { name: "expense_date", label: "Date", type: "date" },
      { name: "category", label: "Category", type: "select", options: categories.map((c) => ({ value: c, label: c })) },
      { name: "description", label: "Description" },
      { name: "vendor_id", label: "Vendor", type: "select", options: vendorOptions(vendors) },
      { name: "vendor_name", label: "Vendor name (if not in list)" },
      { name: "amount", label: "Amount", type: "number", step: "0.01", required: true },
      { name: "tax_amount", label: "Tax", type: "number", step: "0.01" },
      { name: "payment_method", label: "Payment method" },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [vendors]);
  return <CrudPage config={config} />;
}

/* ---------------- SALES ---------------- */
export function SalesPage() {
  const config = useMemo(() => ({
    title: "Sales",
    subtitle: "Revenue and customer transactions",
    endpoint: "/sales",
    createLabel: "Add sale",
    searchPlaceholder: "Search invoice # or customer...",
    dateField: "sale_date",
    exportType: "sales",
    emptyTitle: "No sales recorded",
    emptyDesc: "Record sales manually or confirm sales invoices from documents.",
    columns: [
      { key: "sale_number", label: "Sale #", render: (r) => <span className="font-medium text-gray-900 dark:text-white">{r.sale_number || "—"}</span> },
      { key: "customer_name", label: "Customer", render: (r) => r.customer_name || "—" },
      { key: "sale_date", label: "Date", render: (r) => <span className="text-gray-500 dark:text-zinc-400">{formatDate(r.sale_date)}</span> },
      { key: "total", label: "Total", className: "text-right tabular-nums text-gray-900 dark:text-white font-medium", render: (r) => formatCurrency(r.total, r.currency) },
      { key: "status", label: "Status", render: (r) => <Badge status={r.status} /> },
    ],
    fields: [
      { name: "sale_number", label: "Sale / invoice number" },
      { name: "customer_name", label: "Customer name" },
      { name: "sale_date", label: "Sale date", type: "date" },
      { name: "subtotal", label: "Subtotal", type: "number", step: "0.01" },
      { name: "tax_amount", label: "Tax", type: "number", step: "0.01" },
      { name: "total", label: "Total", type: "number", step: "0.01" },
      { name: "currency", label: "Currency" },
      { name: "status", label: "Status", type: "select", options: statusOptions(STATUSES.sale) },
    ],
  }), []);
  return <CrudPage config={config} />;
}

/* ---------------- PRODUCTS / INVENTORY ---------------- */
export function InventoryPage() {
  const config = useMemo(() => ({
    title: "Inventory",
    subtitle: "Products, stock levels and reorder points",
    endpoint: "/products",
    createLabel: "Add product",
    searchPlaceholder: "Search name, SKU, category...",
    exportType: "products",
    emptyTitle: "No products tracked",
    emptyDesc: "Add products manually or import inventory spreadsheets. Set reorder levels to get low-stock alerts.",
    columns: [
      { key: "name", label: "Product", render: (r) => <span className="font-medium text-gray-900 dark:text-white">{r.name}</span> },
      { key: "sku", label: "SKU", render: (r) => <span className="font-mono text-[12px] text-gray-500 dark:text-zinc-400">{r.sku || "—"}</span> },
      { key: "category", label: "Category", render: (r) => r.category || "—" },
      {
        key: "current_stock",
        label: "Stock",
        className: "text-right tabular-nums",
        render: (r) => (
          <span
            className={
              Number(r.reorder_level) > 0 && Number(r.current_stock) <= Number(r.reorder_level)
                ? "font-semibold text-rose-600 dark:text-rose-400"
                : "text-gray-700 dark:text-zinc-200"
            }
          >
            {r.current_stock} {r.unit || ""}
          </span>
        ),
      },
      { key: "reorder_level", label: "Reorder at", className: "text-right tabular-nums text-gray-500 dark:text-zinc-400", render: (r) => r.reorder_level || "—" },
      { key: "unit_price", label: "Unit price", className: "text-right tabular-nums text-gray-900 dark:text-white font-medium", render: (r) => formatCurrency(r.unit_price) },
    ],
    fields: [
      { name: "name", label: "Product name", required: true },
      { name: "sku", label: "SKU" },
      { name: "category", label: "Category" },
      { name: "unit", label: "Unit (pcs, kg, box...)" },
      { name: "unit_price", label: "Unit price", type: "number", step: "0.01" },
      { name: "current_stock", label: "Current stock", type: "number", step: "0.001" },
      { name: "reorder_level", label: "Reorder level", type: "number", step: "0.001" },
    ],
  }), []);
  return <CrudPage config={config} />;
}

/* ---------------- PAYMENTS ---------------- */
export function PaymentsPage() {
  const vendors = useVendors();
  const [invoices, setInvoices] = useState([]);
  useEffect(() => {
    api("/invoices", { params: { limit: 200 } })
      .then((r) => setInvoices(r.data || []))
      .catch(() => {});
  }, []);

  const config = useMemo(() => ({
    title: "Payments",
    subtitle: "Money paid to vendors and received from customers",
    endpoint: "/payments",
    createLabel: "Add payment",
    searchPlaceholder: "Search reference or method...",
    dateField: "payment_date",
    exportType: "payments",
    emptyTitle: "No payments recorded",
    emptyDesc: "Record payments manually and link them to invoices for reconciliation.",
    columns: [
      { key: "payment_date", label: "Date", render: (r) => <span className="text-gray-500 dark:text-zinc-400">{formatDate(r.payment_date)}</span> },
      { key: "amount", label: "Amount", className: "text-right tabular-nums text-gray-900 dark:text-white font-medium", render: (r) => formatCurrency(r.amount) },
      { key: "method", label: "Method", render: (r) => r.method || "—" },
      { key: "reference", label: "Reference", render: (r) => <span className="font-mono text-[12px] text-gray-500 dark:text-zinc-400">{r.reference || "—"}</span> },
      {
        key: "invoice_id",
        label: "Invoice",
        render: (r) => {
          const inv = invoices.find((i) => i.id === r.invoice_id);
          return inv ? <span className="text-gray-800 dark:text-zinc-200">{inv.invoice_number || "Linked"}</span> : "—";
        },
      },
      { key: "status", label: "Status", render: (r) => <Badge status={r.status} /> },
    ],
    fields: [
      { name: "amount", label: "Amount", type: "number", step: "0.01", required: true },
      { name: "payment_date", label: "Payment date", type: "date" },
      { name: "method", label: "Method", type: "select", options: ["UPI", "Bank Transfer", "Cash", "Cheque", "Card", "Other"].map((m) => ({ value: m, label: m })) },
      { name: "reference", label: "Reference / UTR" },
      { name: "invoice_id", label: "Linked invoice", type: "select", options: invoices.map((i) => ({ value: i.id, label: `${i.invoice_number || "Invoice"} — ${formatCurrency(i.total)}` })) },
      { name: "vendor_id", label: "Vendor", type: "select", options: vendorOptions(vendors) },
      { name: "status", label: "Status", type: "select", options: statusOptions(STATUSES.expense_payment) },
    ],
  }), [vendors, invoices]);
  return <CrudPage config={config} />;
}

/* ---------------- PURCHASES (POs + GRs tabs) ---------------- */
export function PurchasesPage() {
  const vendors = useVendors();
  const [tab, setTab] = useState("po");

  const poConfig = useMemo(() => ({
    title: "Purchase Orders",
    subtitle: "Orders placed with vendors",
    endpoint: "/purchase-orders",
    createLabel: "Add PO",
    searchPlaceholder: "Search PO # or vendor...",
    dateField: "order_date",
    columns: [
      { key: "po_number", label: "PO #", render: (r) => <span className="font-medium text-gray-900 dark:text-white">{r.po_number || "—"}</span> },
      { key: "vendor_name", label: "Vendor", render: (r) => r.vendor_name || "—" },
      { key: "order_date", label: "Order date", render: (r) => <span className="text-gray-500 dark:text-zinc-400">{formatDate(r.order_date)}</span> },
      { key: "expected_date", label: "Expected", render: (r) => <span className="text-gray-500 dark:text-zinc-400">{formatDate(r.expected_date)}</span> },
      { key: "total", label: "Total", className: "text-right tabular-nums text-gray-900 dark:text-white font-medium", render: (r) => formatCurrency(r.total, r.currency) },
      { key: "status", label: "Status", render: (r) => <Badge status={r.status} /> },
    ],
    fields: [
      { name: "po_number", label: "PO number" },
      { name: "vendor_id", label: "Vendor", type: "select", options: vendorOptions(vendors) },
      { name: "vendor_name", label: "Vendor name" },
      { name: "order_date", label: "Order date", type: "date" },
      { name: "expected_date", label: "Expected date", type: "date" },
      { name: "subtotal", label: "Subtotal", type: "number", step: "0.01" },
      { name: "tax_amount", label: "Tax", type: "number", step: "0.01" },
      { name: "total", label: "Total", type: "number", step: "0.01" },
      { name: "status", label: "Status", type: "select", options: statusOptions(STATUSES.po) },
    ],
  }), [vendors]);

  const grConfig = useMemo(() => ({
    title: "Goods Receipts",
    subtitle: "Materials and goods received",
    endpoint: "/goods-receipts",
    createLabel: "Add receipt",
    searchPlaceholder: "Search GR # or notes...",
    dateField: "receipt_date",
    columns: [
      { key: "gr_number", label: "GR #", render: (r) => <span className="font-medium text-gray-900 dark:text-white">{r.gr_number || "—"}</span> },
      { key: "receipt_date", label: "Receipt date", render: (r) => <span className="text-gray-500 dark:text-zinc-400">{formatDate(r.receipt_date)}</span> },
      { key: "status", label: "Status", render: (r) => <Badge status={r.status} /> },
      { key: "notes", label: "Notes", render: (r) => <span className="block max-w-[200px] truncate text-gray-500 dark:text-zinc-400">{r.notes || "—"}</span> },
    ],
    fields: [
      { name: "gr_number", label: "GR number" },
      { name: "receipt_date", label: "Receipt date", type: "date" },
      { name: "notes", label: "Notes", type: "textarea" },
      { name: "status", label: "Status", type: "select", options: statusOptions(["received", "partial", "cancelled"]) },
    ],
  }), []);

  return (
    <div>
      <div className="mb-5 flex flex-wrap gap-2">
        {[["po", "Purchase Orders"], ["gr", "Goods Receipts"]].map(([k, label]) => (
          <button
            type="button"
            key={k}
            onClick={() => setTab(k)}
            className={`rounded-full border px-4 py-1.5 text-[12.5px] font-semibold transition-all ${
              tab === k
                ? "border-orange-500 bg-orange-500 text-white shadow-sm"
                : "border-gray-200 bg-white text-gray-600 hover:border-gray-300 hover:text-gray-900 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-400 dark:hover:border-white/20 dark:hover:text-white"
            }`}
          >
            {label}
          </button>
        ))}
      </div>
      {tab === "po" ? <CrudPage config={poConfig} /> : <CrudPage config={grConfig} />}
    </div>
  );
}
