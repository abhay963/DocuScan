import express from "express";
import crypto from "node:crypto";

import pool from "../config/db.js";
import { requireAuth, requireBusiness, withTenant, audit } from "../middleware/auth.js";

const router = express.Router();
router.use(requireAuth);

const BUSINESS_FIELDS = [
  "name", "business_type", "gstin", "address", "contact", "currency",
];

/* GET /api/v1/business — current workspace (or onboarding flag) */
router.get("/", async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT id, business_code, name, business_type, gstin, address, contact, currency, created_at
       FROM businesses WHERE owner_user_id = $1`,
      [req.user.id]
    );
    if (!rows.length) {
      return res.json({ success: true, data: null, needsOnboarding: true });
    }
    res.json({ success: true, data: rows[0], needsOnboarding: false });
  } catch (err) {
    next(err);
  }
});

/* POST /api/v1/business/onboarding — create workspace */
router.post("/onboarding", async (req, res, next) => {
  try {
    const b = req.body || {};
    if (!b.name || !String(b.name).trim()) {
      return res.status(400).json({ success: false, message: "Business name is required" });
    }

    const businessCode = `DS-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;

    const result = await pool.query(
      `INSERT INTO businesses
         (owner_user_id, business_code, name, business_type, gstin, address, contact, currency)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
       ON CONFLICT (owner_user_id) DO NOTHING
       RETURNING id, business_code, name, business_type, gstin, address, contact, currency, created_at`,
      [
        req.user.id,
        businessCode,
        String(b.name).trim(),
        b.business_type || null,
        b.gstin || null,
        JSON.stringify(b.address || {}),
        JSON.stringify(b.contact || {}),
        b.currency || "INR",
      ]
    );

    if (!result.rows.length) {
      return res.status(409).json({
        success: false,
        message: "Business workspace already exists",
      });
    }

    await withTenant(result.rows[0].id, (client) =>
      audit(client, result.rows[0].id, req.user.id, "business.onboard", "business", result.rows[0].id, {
        name: b.name,
      })
    );

    res.status(201).json({ success: true, data: result.rows[0] });
  } catch (err) {
    next(err);
  }
});

/* PATCH /api/v1/business — update profile */
router.patch("/", requireBusiness, async (req, res, next) => {
  try {
    const b = req.body || {};
    const sets = [];
    const vals = [];
    let i = 1;

    for (const f of BUSINESS_FIELDS) {
      if (b[f] !== undefined) {
        sets.push(`${f} = $${i++}`);
        vals.push(
          ["address", "contact"].includes(f)
            ? JSON.stringify(b[f])
            : b[f]
        );
      }
    }
    if (!sets.length) {
      return res.status(400).json({ success: false, message: "Nothing to update" });
    }
    sets.push("updated_at = now()");
    vals.push(req.business.id);

    const { rows } = await pool.query(
      `UPDATE businesses SET ${sets.join(", ")} WHERE id = $${i}
       RETURNING id, business_code, name, business_type, gstin, address, contact, currency, created_at`,
      vals
    );

    await withTenant(req.business.id, (client) =>
      audit(client, req.business.id, req.user.id, "business.update", "business", req.business.id, b)
    );

    res.json({ success: true, data: rows[0] });
  } catch (err) {
    next(err);
  }
});

export default router;

/* GET /api/v1/business/audit — recent activity log for this workspace */
router.get("/audit", requireAuth, requireBusiness, async (req, res, next) => {
  try {
    const limit = Math.min(Number(req.query.limit) || 100, 300);
    const { rows } = await pool.query(
      `SELECT id, actor_user_id, action, entity_type, entity_id, metadata, created_at
       FROM audit_events
       WHERE business_id = $1
       ORDER BY created_at DESC
       LIMIT $2`,
      [req.business.id, limit]
    );
    res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
});
