import express from "express";

import pool from "../config/db.js";
import { requireAuth, requireBusiness, withTenant } from "../middleware/auth.js";
import { runCopilot } from "../services/copilot.service.js";

const router = express.Router();
router.use(requireAuth, requireBusiness);

/* POST /api/v1/copilot/chat */
router.post("/chat", async (req, res, next) => {
  try {
    const { message } = req.body || {};
    if (!message || !String(message).trim()) {
      return res.status(400).json({ success: false, message: "Message is required" });
    }
    if (String(message).length > 2000) {
      return res.status(400).json({ success: false, message: "Message too long" });
    }

    const businessId = req.business.id;

    // Load recent history for context.
    const history = await withTenant(businessId, async (client) => {
      const { rows } = await client.query(
        `SELECT role, content FROM chat_messages
         WHERE business_id=$1 ORDER BY created_at DESC LIMIT 10`,
        [businessId]
      );
      return rows.reverse();
    });

    const result = await runCopilot(businessId, String(message).trim(), history);

    // Persist conversation (tenant-scoped).
    await withTenant(businessId, async (client) => {
      await client.query(
        `INSERT INTO chat_messages (business_id, role, content) VALUES ($1,'user',$2)`,
        [businessId, String(message).trim()]
      );
      await client.query(
        `INSERT INTO chat_messages (business_id, role, content, tool_calls) VALUES ($1,'assistant',$2,$3)`,
        [businessId, result.answer, JSON.stringify(result.toolCalls)]
      );
    });

    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
});

/* GET /api/v1/copilot/history */
router.get("/history", async (req, res, next) => {
  try {
    const rows = await withTenant(req.business.id, async (client) => {
      const { rows } = await client.query(
        `SELECT id, role, content, tool_calls, created_at FROM chat_messages
         WHERE business_id=$1 ORDER BY created_at ASC LIMIT 100`,
        [req.business.id]
      );
      return rows;
    });
    res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
});

/* DELETE /api/v1/copilot/history */
router.delete("/history", async (req, res, next) => {
  try {
    await withTenant(req.business.id, (client) =>
      client.query(`DELETE FROM chat_messages WHERE business_id=$1`, [req.business.id])
    );
    res.json({ success: true, message: "History cleared" });
  } catch (err) {
    next(err);
  }
});

export default router;
