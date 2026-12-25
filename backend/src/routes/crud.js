import express from "express";

import { requireAuth, requireBusiness, withTenant, audit } from "../middleware/auth.js";

/* ------------------------------------------------------------------ */
/* Generic tenant-scoped CRUD router factory                           */
/* Every query runs inside withTenant() so Postgres RLS enforces       */
/* business isolation. business_id is NEVER accepted from the client.  */
/* ------------------------------------------------------------------ */

const NUMERIC_FIELDS = new Set([
  "subtotal", "tax_amount", "total", "amount", "unit_price",
  "current_stock", "reorder_level", "quantity", "unit_cost", "quantity_received",
]);

function sanitize(row, allowedFields) {
  const out = {};
  for (const f of allowedFields) {
    if (row[f] !== undefined) out[f] = row[f];
  }
  // Coerce numeric fields
  for (const [k, v] of Object.entries(out)) {
    if (NUMERIC_FIELDS.has(k) && v !== null && v !== "") {
      const n = Number(v);
      out[k] = Number.isFinite(n) ? n : null;
    }
  }
  return out;
}

function parseJsonbFields(row, jsonbFields = []) {
  for (const f of jsonbFields) {
    if (typeof row[f] === "string") {
      try {
        row[f] = JSON.parse(row[f]);
      } catch {
        /* keep as-is */
      }
    }
  }
  return row;
}

export function createCrudRouter({
  table,
  fields,
  required = [],
  jsonbFields = [],
  searchFields = [],
  dateField = null,
  childItems = null, // { table, fk, fields } e.g. invoice line items
  auditEntity,
  extraListQuery = null, // async (client, businessId, query) => rows override
}) {
  const router = express.Router();
  router.use(requireAuth, requireBusiness);

  const cols = ["id", "business_id", ...fields, "created_at", "updated_at"]
    .filter((v, i, a) => a.indexOf(v) === i)
    .join(", ");

  /* LIST */
  router.get("/", async (req, res, next) => {
    try {
      const page = Math.max(1, parseInt(req.query.page, 10) || 1);
      const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 25));
      const offset = (page - 1) * limit;
      const { q, from, to, ...filters } = req.query;

      const where = ["business_id = $1"];
      const vals = [req.business.id];
      let i = 2;

      // Allowlisted equality filters only.
      for (const [k, v] of Object.entries(filters)) {
        if (fields.includes(k) && v !== undefined && v !== "") {
          where.push(`${k} = $${i++}`);
          vals.push(v);
        }
      }
      if (q && searchFields.length) {
        const ors = searchFields.map((f) => `${f} ILIKE $${i}`);
        vals.push(`%${q}%`);
        where.push(`(${ors.join(" OR ")})`);
        i++;
      }
      if (dateField) {
        if (from) {
          where.push(`${dateField} >= $${i++}`);
          vals.push(from);
        }
        if (to) {
          where.push(`${dateField} <= $${i++}`);
          vals.push(to);
        }
      }

      const whereSql = `WHERE ${where.join(" AND ")}`;

      const rows = await withTenant(req.business.id, async (client) => {
        const countRes = await client.query(
          `SELECT COUNT(*)::int AS total FROM ${table} ${whereSql}`,
          vals
        );
        const dataRes = await client.query(
          `SELECT ${cols} FROM ${table} ${whereSql}
           ORDER BY created_at DESC LIMIT $${i} OFFSET $${i + 1}`,
          [...vals, limit, offset]
        );
        return { total: countRes.rows[0].total, rows: dataRes.rows };
      });

      res.json({
        success: true,
        data: rows.rows.map((r) => parseJsonbFields(r, jsonbFields)),
        pagination: {
          page,
          limit,
          total: rows.total,
          pages: Math.ceil(rows.total / limit),
        },
      });
    } catch (err) {
      next(err);
    }
  });

  /* GET ONE */
  router.get("/:id", async (req, res, next) => {
    try {
      const row = await withTenant(req.business.id, async (client) => {
        const { rows } = await client.query(
          `SELECT ${cols} FROM ${table} WHERE id = $1 AND business_id = $2`,
          [req.params.id, req.business.id]
        );
        if (!rows[0]) return null;
        if (childItems) {
          const items = await client.query(
            `SELECT * FROM ${childItems.table} WHERE ${childItems.fk} = $1 AND business_id = $2`,
            [req.params.id, req.business.id]
          );
          rows[0].items = items.rows;
        }
        return rows[0];
      });
      if (!row) return res.status(404).json({ success: false, message: "Not found" });
      res.json({ success: true, data: parseJsonbFields(row, jsonbFields) });
    } catch (err) {
      next(err);
    }
  });

  /* CREATE */
  router.post("/", async (req, res, next) => {
    try {
      const body = sanitize(req.body || {}, fields);
      for (const r of required) {
        if (body[r] === undefined || body[r] === null || body[r] === "") {
          return res.status(400).json({ success: false, message: `${r} is required` });
        }
      }

      const result = await withTenant(req.business.id, async (client) => {
        const keys = Object.keys(body);
        const vals = Object.values(body);
        const placeholders = keys.map((_, idx) => `$${idx + 2}`);
        const insertCols = ["business_id", ...keys].join(", ");
        const insertVals = [req.business.id, ...vals];

        const { rows } = await client.query(
          `INSERT INTO ${table} (${insertCols})
           VALUES ($1, ${placeholders.join(", ")})
           RETURNING ${cols}`,
          insertVals
        );

        let row = rows[0];
        if (childItems && Array.isArray(req.body.items)) {
          for (const item of req.body.items) {
            const itemFields = sanitize(item, childItems.fields);
            const iKeys = Object.keys(itemFields);
            if (!iKeys.length) continue;
            await client.query(
              `INSERT INTO ${childItems.table} (business_id, ${childItems.fk}, ${iKeys.join(", ")})
               VALUES ($1, $2, ${iKeys.map((_, idx) => `$${idx + 3}`).join(", ")})`,
              [req.business.id, row.id, ...Object.values(itemFields)]
            );
          }
          const items = await client.query(
            `SELECT * FROM ${childItems.table} WHERE ${childItems.fk} = $1`,
            [row.id]
          );
          row.items = items.rows;
        }

        await audit(client, req.business.id, req.user.id, "create", auditEntity || table, row.id, body);
        return row;
      });

      res.status(201).json({ success: true, data: parseJsonbFields(result, jsonbFields) });
    } catch (err) {
      if (err.code === "23505") {
        return res.status(409).json({ success: false, message: "Duplicate record" });
      }
      next(err);
    }
  });

  /* UPDATE */
  router.patch("/:id", async (req, res, next) => {
    try {
      const body = sanitize(req.body || {}, fields);
      const keys = Object.keys(body);
      if (!keys.length) {
        return res.status(400).json({ success: false, message: "Nothing to update" });
      }

      const row = await withTenant(req.business.id, async (client) => {
        const sets = keys.map((k, idx) => `${k} = $${idx + 2}`);
        const { rows } = await client.query(
          `UPDATE ${table} SET ${sets.join(", ")}, updated_at = now()
           WHERE id = $1 AND business_id = $${keys.length + 2} RETURNING ${cols}`,
          [req.params.id, ...Object.values(body), req.business.id]
        );
        if (!rows[0]) return null;

        if (childItems && Array.isArray(req.body.items)) {
          await client.query(
            `DELETE FROM ${childItems.table} WHERE ${childItems.fk} = $1 AND business_id = $2`,
            [req.params.id, req.business.id]
          );
          for (const item of req.body.items) {
            const itemFields = sanitize(item, childItems.fields);
            const iKeys = Object.keys(itemFields);
            if (!iKeys.length) continue;
            await client.query(
              `INSERT INTO ${childItems.table} (business_id, ${childItems.fk}, ${iKeys.join(", ")})
               VALUES ($1, $2, ${iKeys.map((_, idx) => `$${idx + 3}`).join(", ")})`,
              [req.business.id, req.params.id, ...Object.values(itemFields)]
            );
          }
        }

        await audit(client, req.business.id, req.user.id, "update", auditEntity || table, req.params.id, body);
        return rows[0];
      });

      if (!row) return res.status(404).json({ success: false, message: "Not found" });
      res.json({ success: true, data: parseJsonbFields(row, jsonbFields) });
    } catch (err) {
      next(err);
    }
  });

  /* DELETE */
  router.delete("/:id", async (req, res, next) => {
    try {
      const ok = await withTenant(req.business.id, async (client) => {
        const { rowCount } = await client.query(
          `DELETE FROM ${table} WHERE id = $1 AND business_id = $2`,
          [req.params.id, req.business.id]
        );
        if (rowCount) {
          await audit(client, req.business.id, req.user.id, "delete", auditEntity || table, req.params.id, {});
        }
        return rowCount > 0;
      });
      if (!ok) return res.status(404).json({ success: false, message: "Not found" });
      res.json({ success: true, message: "Deleted" });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
