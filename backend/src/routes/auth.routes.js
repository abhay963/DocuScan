import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import rateLimit from "express-rate-limit";

import pool from "../config/db.js";
import { requireAuth } from "../middleware/auth.js";

const router = express.Router();

const JWT_SECRET = process.env.JWT_SECRET;
const TOKEN_TTL = process.env.JWT_TTL || "7d";
const COOKIE_NAME = "ds_token";

function cookieOptions() {
  const isProduction = process.env.NODE_ENV === "production";
  return {
    httpOnly: true,
    sameSite: isProduction ? "none" : "lax",
    secure: isProduction,
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: "/",
  };
}

function signToken(user) {
  return jwt.sign(
    { sub: user.id, email: user.email },
    JWT_SECRET,
    { expiresIn: TOKEN_TTL }
  );
}

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many attempts, try again later" },
});

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/* POST /api/v1/auth/register */
router.post("/register", authLimiter, async (req, res, next) => {
  try {
    const { name, email, password } = req.body || {};

    if (!email || !EMAIL_RE.test(String(email))) {
      return res.status(400).json({ success: false, message: "Valid email is required" });
    }
    if (!password || String(password).length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 8 characters",
      });
    }

    const normalized = String(email).trim().toLowerCase();
    const hash = await bcrypt.hash(String(password), 12);

    const { rows } = await pool.query(
      `INSERT INTO users (email, name, password_hash)
       VALUES ($1, $2, $3)
       ON CONFLICT (lower(email)) WHERE email IS NOT NULL DO NOTHING
       RETURNING id, email, name, created_at`,
      [normalized, name ? String(name).trim() : null, hash]
    );

    // ON CONFLICT with partial unique index needs matching predicate — fallback check:
    let user = rows[0];
    if (!user) {
      const existing = await pool.query(
        `SELECT id, email, name, created_at FROM users WHERE lower(email) = $1`,
        [normalized]
      );
      if (existing.rows.length) {
        return res.status(409).json({ success: false, message: "An account with this email already exists" });
      }
      // Legacy clerk row without password — allow claim by setting password.
      const legacy = await pool.query(
        `SELECT id, email, name FROM users WHERE lower(email) = $1 AND password_hash IS NULL`,
        [normalized]
      );
      if (legacy.rows.length) {
        await pool.query(`UPDATE users SET password_hash=$1, name=COALESCE($2,name), updated_at=now() WHERE id=$3`,
          [hash, name ? String(name).trim() : null, legacy.rows[0].id]);
        user = legacy.rows[0];
      } else {
        return res.status(409).json({ success: false, message: "An account with this email already exists" });
      }
    }

    const token = signToken(user);
    res.cookie(COOKIE_NAME, token, cookieOptions());
    res.status(201).json({
      success: true,
      token,
      user: { id: user.id, email: user.email, name: user.name },
    });
  } catch (err) {
    next(err);
  }
});

/* POST /api/v1/auth/login */
router.post("/login", authLimiter, async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ success: false, message: "Email and password are required" });
    }

    const { rows } = await pool.query(
      `SELECT id, email, name, password_hash FROM users WHERE lower(email) = $1`,
      [String(email).trim().toLowerCase()]
    );
    const user = rows[0];

    const ok = user?.password_hash && (await bcrypt.compare(String(password), user.password_hash));
    if (!ok) {
      return res.status(401).json({ success: false, message: "Invalid email or password" });
    }

    const token = signToken(user);
    res.cookie(COOKIE_NAME, token, cookieOptions());
    res.json({
      success: true,
      token,
      user: { id: user.id, email: user.email, name: user.name },
    });
  } catch (err) {
    next(err);
  }
});

/* POST /api/v1/auth/logout */
router.post("/logout", (req, res) => {
  res.clearCookie(COOKIE_NAME, { path: "/" });
  res.json({ success: true, message: "Logged out" });
});

/* GET /api/v1/auth/me — returns user or null (no 401 noise for guests) */
router.get("/me", async (req, res, next) => {
  try {
    const header = req.headers.authorization || "";
    const token =
      req.cookies?.[COOKIE_NAME] ||
      (header.startsWith("Bearer ") ? header.slice(7).trim() : null);

    if (!token || !JWT_SECRET) {
      return res.json({ success: true, user: null });
    }

    let payload;
    try {
      payload = jwt.verify(token, JWT_SECRET);
    } catch {
      return res.json({ success: true, user: null });
    }

    const { rows } = await pool.query(
      `SELECT id, email, name, created_at FROM users WHERE id = $1`,
      [payload.sub]
    );
    res.json({ success: true, user: rows[0] || null });
  } catch (err) {
    next(err);
  }
});

export { signToken, COOKIE_NAME };
export default router;
