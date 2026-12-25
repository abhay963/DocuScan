import { createCrudRouter } from "./crud.js";

export const invoiceRouter = createCrudRouter({
  table: "invoices",
  fields: [
    "invoice_number", "vendor_id", "vendor_name", "invoice_date", "due_date",
    "subtotal", "tax_amount", "total", "currency", "status", "source",
    "confidence", "document_id",
  ],
  required: [],
  dateField: "invoice_date",
  searchFields: ["invoice_number", "vendor_name"],
  childItems: {
    table: "invoice_items",
    fk: "invoice_id",
    fields: ["description", "quantity", "unit", "unit_price", "amount", "product_id"],
  },
});

export const vendorRouter = createCrudRouter({
  table: "vendors",
  fields: ["name", "gstin", "contact"],
  required: ["name"],
  jsonbFields: ["contact"],
  searchFields: ["name", "gstin"],
});

export const expenseRouter = createCrudRouter({
  table: "expenses",
  fields: [
    "expense_date", "category", "vendor_id", "vendor_name", "description",
    "amount", "tax_amount", "payment_method", "source", "document_id",
  ],
  required: ["amount"],
  dateField: "expense_date",
  searchFields: ["description", "vendor_name", "category"],
});

export const saleRouter = createCrudRouter({
  table: "sales",
  fields: [
    "sale_number", "customer_name", "sale_date", "subtotal", "tax_amount",
    "total", "currency", "status", "source", "document_id",
  ],
  dateField: "sale_date",
  searchFields: ["sale_number", "customer_name"],
});

export const productRouter = createCrudRouter({
  table: "products",
  fields: [
    "sku", "name", "category", "unit", "unit_price", "current_stock",
    "reorder_level",
  ],
  required: ["name"],
  searchFields: ["name", "sku", "category"],
});

export const paymentRouter = createCrudRouter({
  table: "payments",
  fields: [
    "invoice_id", "vendor_id", "amount", "payment_date", "method",
    "reference", "status", "document_id",
  ],
  required: ["amount"],
  dateField: "payment_date",
  searchFields: ["reference", "method"],
});

export const poRouter = createCrudRouter({
  table: "purchase_orders",
  fields: [
    "po_number", "vendor_id", "vendor_name", "order_date", "expected_date",
    "status", "subtotal", "tax_amount", "total", "currency", "document_id",
  ],
  dateField: "order_date",
  searchFields: ["po_number", "vendor_name"],
});

export const grRouter = createCrudRouter({
  table: "goods_receipts",
  fields: ["gr_number", "po_id", "receipt_date", "status", "notes", "document_id"],
  dateField: "receipt_date",
  searchFields: ["gr_number", "notes"],
  childItems: {
    table: "goods_receipt_items",
    fk: "goods_receipt_id",
    fields: ["description", "quantity_received", "unit"],
  },
});
