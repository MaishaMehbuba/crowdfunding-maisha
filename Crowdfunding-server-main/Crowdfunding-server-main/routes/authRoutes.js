import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import rateLimit from "express-rate-limit";
import { query, withTransaction } from "../config/db.js";
import { findUserByEmail, findUserById } from "../utils/dbHelpers.js";
import { sendEmail, emailTemplates } from "../utils/email.js";
import { verifyFirebaseIdToken } from "../utils/firebaseAuth.js";
import {
  signAccessToken,
  signRefreshToken,
  REFRESH_COOKIE_NAME,
  refreshCookieOptions,
  generateRawAndHashedToken,
  hashToken,
} from "../utils/tokens.js";

const router = express.Router();
const CLIENT_URL = (process.env.CLIENT_URL || "http://localhost:5173").split(",")[0];

// Tighter rate limit on auth endpoints — brute-force / credential-stuffing protection
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 30, standardHeaders: true, legacyHeaders: false });
router.use(authLimiter);

const issueTokens = (res, user) => {
  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);
  res.cookie(REFRESH_COOKIE_NAME, refreshToken, refreshCookieOptions);
  return accessToken;
};

const makeReferralCode = (name) => {
  const prefix = (name || "USER")
    .split(" ")[0]
    .replace(/[^a-zA-Z0-9]/g, "")
    .slice(0, 5)
    .toUpperCase() || "USER";
  return `${prefix}${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
};

const generateUniqueReferralCode = async (name, conn) => {
  for (let i = 0; i < 5; i += 1) {
    const candidate = makeReferralCode(name);
    const existing = await query("SELECT id FROM user_referrals WHERE referral_code = ? LIMIT 1", [candidate], conn);
    if (!existing[0]) return candidate;
  }
  return `USR${Date.now().toString(36).toUpperCase()}`;
};

// Register with email + password. Supporters start with 50 credits, Creators with 20.
router.post("/register", async (req, res) => {
  try {
    const { name, email, photoURL, password, role, referralCode } = req.body;
    if (!name || !email || !password) return res.status(400).json({ message: "Missing required fields" });
    if (password.length < 6) return res.status(400).json({ message: "Password must be at least 6 characters" });

    const normalizedEmail = email.trim().toLowerCase();
    const userRole = role === "Creator" ? "Creator" : "Supporter";
    const hashedPassword = await bcrypt.hash(password, 10);
    const { raw, hashed: hashedVerifyToken } = generateRawAndHashedToken();

    const { user, conflict } = await withTransaction(async (conn) => {
      const existing = await query("SELECT id FROM users WHERE email = ? LIMIT 1 FOR UPDATE", [normalizedEmail], conn);
      if (existing[0]) return { conflict: true };

      let referrer = null;
      if (referralCode) {
        const refRows = await query(
          `SELECT u.id, u.email
           FROM user_referrals ur
           INNER JOIN users u ON u.id = ur.user_id
           WHERE ur.referral_code = ?
           LIMIT 1 FOR UPDATE`,
          [String(referralCode).trim().toUpperCase()],
          conn
        );
        referrer = refRows[0] || null;
      }

      const baseCredits = userRole === "Creator" ? 20 : 50;
      const refereeBonus = referrer ? 10 : 0;
      const referrerBonus = referrer ? 20 : 0;

      const userInsert = await query(
        `INSERT INTO users (name, email, photo_url, password_hash, role, credits, provider, is_verified, refresh_token_version)
         VALUES (?, ?, ?, ?, ?, ?, 'password', FALSE, 0)`,
        [name.trim(), normalizedEmail, photoURL || "", hashedPassword, userRole, baseCredits + refereeBonus],
        conn
      );
      const userId = userInsert.insertId;

      const ownReferralCode = await generateUniqueReferralCode(name, conn);
      await query(
        `INSERT INTO user_referrals (user_id, referral_code, referred_by_user_id, referrer_bonus_credits, referee_bonus_credits)
         VALUES (?, ?, ?, ?, ?)`,
        [userId, ownReferralCode, referrer ? referrer.id : null, referrerBonus, refereeBonus],
        conn
      );

      if (userRole === "Creator") {
        await query(
          `INSERT INTO creator_subscriptions (user_id, plan, status)
           VALUES (?, 'Free', 'inactive')`,
          [userId],
          conn
        );
      }

      await query(
        `INSERT INTO user_security_tokens (user_id, token_type, token_hash, expires_at)
         VALUES (?, 'email_verification', ?, DATE_ADD(NOW(), INTERVAL 24 HOUR))`,
        [userId, hashedVerifyToken],
        conn
      );

      if (referrer) {
        await query("UPDATE users SET credits = credits + ? WHERE id = ?", [referrerBonus, referrer.id], conn);
      }

      const createdUser = await findUserById(userId, conn);
      return { user: createdUser, conflict: false };
    });

    if (conflict) {
      return res.status(409).json({ message: "An account with this email already exists" });
    }

    await sendEmail({
      to: user.email,
      subject: "Confirm your email — Founded",
      html: emailTemplates.verifyEmail(`${CLIENT_URL}/verify-email/${raw}`),
    });

    const accessToken = issueTokens(res, user);
    res.status(201).json({ token: accessToken });
  } catch (err) {
    res.status(500).json({ message: "Registration failed", error: err.message });
  }
});

router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    const normalizedEmail = String(email || "").trim().toLowerCase();
    const user = await findUserByEmail(normalizedEmail);
    if (!user || !user.password_hash) {
      return res.status(401).json({ message: "Incorrect email or password" });
    }

    const match = await bcrypt.compare(String(password || ""), user.password_hash);
    if (!match) return res.status(401).json({ message: "Incorrect email or password" });

    const accessToken = issueTokens(res, user);
    res.json({ token: accessToken });
  } catch (err) {
    res.status(500).json({ message: "Login failed", error: err.message });
  }
});

// Google sign-in: verifies Firebase ID token, then finds or creates the user
router.post("/google", async (req, res) => {
  try {
    const { idToken, role } = req.body;
    const verified = await verifyFirebaseIdToken(idToken);

    const normalizedEmail = verified.email.toLowerCase();
    const displayName = verified.name || req.body.name || normalizedEmail.split("@")[0];
    const photoURL = verified.picture || req.body.photoURL || "";
    const isVerified = verified.email_verified !== false;
    const userRole = role === "Creator" ? "Creator" : "Supporter";

    const user = await withTransaction(async (conn) => {
      const existing = await findUserByEmail(normalizedEmail, conn);
      if (existing) return existing;

      const credits = userRole === "Creator" ? 20 : 50;
      const insertRes = await query(
        `INSERT INTO users (name, email, photo_url, password_hash, role, credits, provider, is_verified, refresh_token_version)
         VALUES (?, ?, ?, NULL, ?, ?, 'google', ?, 0)`,
        [displayName, normalizedEmail, photoURL, userRole, credits, isVerified],
        conn
      );
      const userId = insertRes.insertId;

      const ownReferralCode = await generateUniqueReferralCode(displayName, conn);
      await query(
        `INSERT INTO user_referrals (user_id, referral_code) VALUES (?, ?)`,
        [userId, ownReferralCode],
        conn
      );

      if (userRole === "Creator") {
        await query(
          `INSERT INTO creator_subscriptions (user_id, plan, status) VALUES (?, 'Free', 'inactive')`,
          [userId],
          conn
        );
      }

      return findUserById(userId, conn);
    });

    const accessToken = issueTokens(res, user);
    res.json({ token: accessToken });
  } catch (err) {
    const status = err.status || (err.name === "JsonWebTokenError" || err.name === "TokenExpiredError" ? 401 : 500);
    res.status(status).json({ message: err.message || "Google sign-in failed" });
  }
});

// Rotate a short-lived access token using the httpOnly refresh cookie
router.post("/refresh", async (req, res) => {
  const token = req.cookies?.[REFRESH_COOKIE_NAME];
  if (!token) return res.status(401).json({ message: "No refresh token" });
  try {
    const decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET);
    const user = await findUserById(decoded.id);
    if (!user || Number(user.refresh_token_version || 0) !== Number(decoded.v)) {
      return res.status(401).json({ message: "Refresh token invalid" });
    }
    const accessToken = signAccessToken(user);
    res.json({ token: accessToken });
  } catch {
    res.status(401).json({ message: "Refresh token expired or invalid" });
  }
});

// Clears the refresh cookie and invalidates it server-side
router.post("/logout", async (req, res) => {
  const token = req.cookies?.[REFRESH_COOKIE_NAME];
  res.clearCookie(REFRESH_COOKIE_NAME, { path: "/auth" });
  if (token) {
    try {
      const decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET, { ignoreExpiration: true });
      await query("UPDATE users SET refresh_token_version = refresh_token_version + 1 WHERE id = ?", [decoded.id]);
    } catch {
      /* token already invalid — nothing to revoke */
    }
  }
  res.json({ message: "Logged out" });
});

router.post("/resend-verification", async (req, res) => {
  try {
    const { email } = req.body;
    const user = await findUserByEmail(email);
    // Always respond success — don't leak whether an account exists
    if (!user || user.is_verified) {
      return res.json({ message: "If that account needs verification, an email has been sent." });
    }

    const { raw, hashed } = generateRawAndHashedToken();
    await query(
      `INSERT INTO user_security_tokens (user_id, token_type, token_hash, expires_at, used_at)
       VALUES (?, 'email_verification', ?, DATE_ADD(NOW(), INTERVAL 24 HOUR), NULL)
       ON DUPLICATE KEY UPDATE
         token_hash = VALUES(token_hash),
         expires_at = VALUES(expires_at),
         used_at = NULL`,
      [user.id, hashed]
    );

    await sendEmail({
      to: user.email,
      subject: "Confirm your email — Founded",
      html: emailTemplates.verifyEmail(`${CLIENT_URL}/verify-email/${raw}`),
    });

    res.json({ message: "If that account needs verification, an email has been sent." });
  } catch (err) {
    res.status(500).json({ message: "Could not resend verification email", error: err.message });
  }
});

router.get("/verify-email/:token", async (req, res) => {
  try {
    const hashed = hashToken(req.params.token);
    const verified = await withTransaction(async (conn) => {
      const rows = await query(
        `SELECT id, user_id
         FROM user_security_tokens
         WHERE token_hash = ?
           AND token_type = 'email_verification'
           AND used_at IS NULL
           AND expires_at > NOW()
         LIMIT 1 FOR UPDATE`,
        [hashed],
        conn
      );
      const tokenRow = rows[0];
      if (!tokenRow) return false;

      await query("UPDATE users SET is_verified = TRUE WHERE id = ?", [tokenRow.user_id], conn);
      await query("UPDATE user_security_tokens SET used_at = NOW() WHERE id = ?", [tokenRow.id], conn);
      return true;
    });

    if (!verified) return res.status(400).json({ message: "Verification link is invalid or expired" });
    res.json({ message: "Email verified" });
  } catch (err) {
    res.status(500).json({ message: "Email verification failed", error: err.message });
  }
});

router.post("/forgot-password", async (req, res) => {
  try {
    const { email } = req.body;
    const user = await findUserByEmail(email);
    // Always respond success — don't leak whether an email exists
    if (!user || !user.password_hash) {
      return res.json({ message: "If that account exists, a reset link has been sent." });
    }

    const { raw, hashed } = generateRawAndHashedToken();
    await query(
      `INSERT INTO user_security_tokens (user_id, token_type, token_hash, expires_at, used_at)
       VALUES (?, 'password_reset', ?, DATE_ADD(NOW(), INTERVAL 1 HOUR), NULL)
       ON DUPLICATE KEY UPDATE
         token_hash = VALUES(token_hash),
         expires_at = VALUES(expires_at),
         used_at = NULL`,
      [user.id, hashed]
    );

    await sendEmail({
      to: user.email,
      subject: "Reset your password — Founded",
      html: emailTemplates.resetPassword(`${CLIENT_URL}/reset-password/${raw}`),
    });

    res.json({ message: "If that account exists, a reset link has been sent." });
  } catch (err) {
    res.status(500).json({ message: "Password reset request failed", error: err.message });
  }
});

router.post("/reset-password/:token", async (req, res) => {
  try {
    const { password } = req.body;
    if (!password || password.length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters" });
    }

    const hashed = hashToken(req.params.token);
    const hashedPassword = await bcrypt.hash(password, 10);

    const updated = await withTransaction(async (conn) => {
      const rows = await query(
        `SELECT id, user_id
         FROM user_security_tokens
         WHERE token_hash = ?
           AND token_type = 'password_reset'
           AND used_at IS NULL
           AND expires_at > NOW()
         LIMIT 1 FOR UPDATE`,
        [hashed],
        conn
      );
      const tokenRow = rows[0];
      if (!tokenRow) return false;

      await query(
        "UPDATE users SET password_hash = ?, refresh_token_version = refresh_token_version + 1 WHERE id = ?",
        [hashedPassword, tokenRow.user_id],
        conn
      );
      await query("UPDATE user_security_tokens SET used_at = NOW() WHERE id = ?", [tokenRow.id], conn);
      return true;
    });

    if (!updated) return res.status(400).json({ message: "Reset link is invalid or expired" });
    res.json({ message: "Password updated — you can log in now" });
  } catch (err) {
    res.status(500).json({ message: "Password reset failed", error: err.message });
  }
});

export default router;
