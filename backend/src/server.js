import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit";

import authRoutes from "./routes/auth.routes.js";
import businessRoutes from "./routes/business.routes.js";
import documentRoutes from "./routes/documents.routes.js";
import reconciliationRoutes from "./routes/reconciliation.routes.js";
import analyticsRoutes from "./routes/analytics.routes.js";
import copilotRoutes from "./routes/copilot.routes.js";
import {
  invoiceRouter,
  vendorRouter,
  expenseRouter,
  saleRouter,
  productRouter,
  paymentRouter,
  poRouter,
  grRouter,
} from "./routes/modules.js";

import pool from "./config/db.js";

dotenv.config();

const app = express();

// Required on Render (behind reverse proxy) so secure cookies & rate limiting work properly
app.set("trust proxy", 1);

const allowedOrigins = (process.env.CORS_ORIGINS || "http://localhost:5173,http://localhost:5174,http://127.0.0.1:5173,http://127.0.0.1:5174")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, cb) => {
      // Allow same-origin / non-browser clients with no Origin header.
      if (!origin || allowedOrigins.includes(origin)) return cb(null, true);
      return cb(new Error("Not allowed by CORS"));
    },
    credentials: true,
  })
);

app.use(cookieParser());
app.use(express.json({ limit: "2mb" }));

const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 300,
  standardHeaders: true,
  legacyHeaders: false,
});
app.use("/api/", apiLimiter);

/* ------------------------------------------------------------------ */
/* Health                                                              */
/* ------------------------------------------------------------------ */

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "DocuScan Business Intelligence API",
    version: "2.0.0",
  });
});

app.get("/api/health", async (req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ success: true, status: "ok", database: "connected" });
  } catch (err) {
    res.status(503).json({
      success: false,
      status: "degraded",
      database: "unreachable",
    });
  }
});

/* ------------------------------------------------------------------ */
/* API v1                                                               */
/* ------------------------------------------------------------------ */

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/business", businessRoutes);
app.use("/api/v1/documents", documentRoutes);
app.use("/api/v1/reconciliation", reconciliationRoutes);
app.use("/api/v1/analytics", analyticsRoutes);
app.use("/api/v1/copilot", copilotRoutes);

app.use("/api/v1/invoices", invoiceRouter);
app.use("/api/v1/vendors", vendorRouter);
app.use("/api/v1/expenses", expenseRouter);
app.use("/api/v1/sales", saleRouter);
app.use("/api/v1/products", productRouter);
app.use("/api/v1/payments", paymentRouter);
app.use("/api/v1/purchase-orders", poRouter);
app.use("/api/v1/goods-receipts", grRouter);

/* ------------------------------------------------------------------ */
/* 404 + error handler                                                  */
/* ------------------------------------------------------------------ */

app.use((req, res) => {
  res.status(404).json({ success: false, message: "Route not found" });
});

app.use((err, req, res, next) => {
  console.error("Unhandled error:", err);

  if (err.type === "entity.too.large" || err.status === 413) {
    return res.status(413).json({ success: false, message: "Payload too large" });
  }

  res.status(err.status || 500).json({
    success: false,
    message: err.message || "Internal server error",
    needsOnboarding: err.needsOnboarding || undefined,
  });
});

/* ------------------------------------------------------------------ */

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`DocuScan API running on http://localhost:${PORT}`);
});
