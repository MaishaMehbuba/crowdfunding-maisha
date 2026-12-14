import jwt from "jsonwebtoken";
import crypto from "crypto";

export const signAccessToken = (user) =>
  jwt.sign(
    { email: user.email, role: user.role, id: user.id ?? user._id },
    process.env.JWT_SECRET,
    { expiresIn: "15m" }
  );

export const signRefreshToken = (user) =>
  jwt.sign(
    { id: user.id ?? user._id, v: user.refreshTokenVersion ?? user.refresh_token_version ?? 0 },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: "30d" }
  );

export const REFRESH_COOKIE_NAME = "founded_refresh";

export const refreshCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
  maxAge: 30 * 24 * 60 * 60 * 1000,
  path: "/auth",
};

// Random token for email verification / password reset links. We store only the SHA-256 hash.
export const generateRawAndHashedToken = () => {
  const raw = crypto.randomBytes(32).toString("hex");
  const hashed = crypto.createHash("sha256").update(raw).digest("hex");
  return { raw, hashed };
};

export const hashToken = (raw) => crypto.createHash("sha256").update(raw).digest("hex");
