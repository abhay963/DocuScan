import jwt from "jsonwebtoken";
import pool from "../config/db.js";
import { COOKIE_NAME } from "../routes/auth.routes.js";

const JWT_SECRET = process.env.JWT_SECRET;

/* ------------------------------------------------------------------ */
/* JWT verification (httpOnly cookie or Bearer header)                 */
/* ------------------------------------------------------------------ */

export async function requireAuth(req, res, next) {
  try {
    if (!JWT_SECRET) {
      return res.status(500).json({
        success: false,
        message: "JWT_SECRET is not configured on the server",
      });
    }

    const header = req.headers.authorization || "";
    const token =
      req.cookies?.[COOKIE_NAME] ||
      (header.startsWith("Bearer ") ? header.slice(7).trim() : null);

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Missing authentication token",
      });
    }

    let payload;
    try {
      payload = jwt.verify(token, JWT_SECRET);
    } catch {
      return res.status(401).json({ success: false, message: "Invalid or expired session" });
    }

    const { rows } = await pool.query(
      `SELECT id, email, name, created_at FROM users WHERE id = $1`,
      [payload.sub]
    );
    if (!rows[0]) {
      return res.status(401).json({ success: false, message: "User not found" });
    }

    req.user = rows[0];
    next();
  } catch (err) {
    console.error("Auth middleware error:", err?.message || err);
    next(err);
  }
}

/* ------------------------------------------------------------------ */
/* Business resolution                                                 */
/* ------------------------------------------------------------------ */

export async function requireBusiness(req, res, next) {
  try {
    const { rows } = await pool.query(
      `SELECT * FROM businesses WHERE owner_user_id = $1`,
      [req.user.id]
    );

    if (rows.length === 0) {
      return res.status(428).json({
        success: false,
        needsOnboarding: true,
        message: "Business onboarding required",
      });
    }

    req.business = rows[0];
    next();
  } catch (err) {
    console.error("Business resolution error:", err?.message || err);
    next(err);
  }
}

/* ------------------------------------------------------------------ */
/* Tenant-scoped query helper                                          */
/* ------------------------------------------------------------------ */

export async function withTenant(businessId, fn) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT set_config('app.business_id', $1, true)", [
      businessId,
    ]);
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (err) {
    try {
      await client.query("ROLLBACK");
    } catch {
      /* ignore rollback failure */
    }
    throw err;
  } finally {
    client.release();
  }
}

/* ------------------------------------------------------------------ */
/* Audit logging                                                       */
/* ------------------------------------------------------------------ */

export async function audit(client, businessId, userId, action, entityType, entityId, metadata = {}) {
  await client.query(
    `INSERT INTO audit_events (business_id, actor_user_id, action, entity_type, entity_id, metadata)
     VALUES ($1,$2,$3,$4,$5,$6)`,
    [businessId, userId, action, entityType, entityId || null, JSON.stringify(metadata)]
  );
}
