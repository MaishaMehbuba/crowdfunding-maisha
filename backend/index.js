import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import helmet from "helmet";
import compression from "compression";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit";
import { Server } from "socket.io";
import http from "http";
import { connectDB } from "./config/db.js";
import { setNotificationEmitter } from "./utils/notify.js";

import authRoutes from "./routes/authRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import campaignRoutes from "./routes/campaignRoutes.js";
import contributionRoutes from "./routes/contributionRoutes.js";
import withdrawalRoutes from "./routes/withdrawalRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import paymentRoutes from "./routes/paymentRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import reportRoutes from "./routes/reportRoutes.js";
import contactRoutes from "./routes/contactRoutes.js";
import billingRoutes, { stripeWebhookHandler } from "./routes/billingRoutes.js";
import engagementRoutes from "./routes/engagementRoutes.js";

dotenv.config();

const app = express();
const server = http.createServer(app);
const port = process.env.PORT || 5000;

const configuredOrigins = (process.env.CLIENT_URL || "http://localhost:5173")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

const allowedOrigins = process.env.NODE_ENV === "production"
  ? configuredOrigins
  : [...new Set([...configuredOrigins, "http://127.0.0.1:5173"])];

const io = new Server(server, { cors: { origin: allowedOrigins, credentials: true } });
app.set("io", io);
setNotificationEmitter((notification) => io.emit("notification:new", notification));
io.on("connection", (socket) => socket.emit("platform:ready"));

app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(compression());
app.use(cors({ origin: allowedOrigins, credentials: true }));
app.use(cookieParser());

// Stripe webhooks need the raw request body for signature verification —
// this must be registered BEFORE express.json() strips/parses the body.
app.post("/billing/webhook", express.raw({ type: "application/json" }), stripeWebhookHandler);

app.use(express.json({ limit: "1mb" }));

// Strip null bytes from incoming strings as an extra safeguard alongside parameterized SQL queries.
const sanitizeValue = (value) => {
  if (typeof value === "string") return value.replace(/\0/g, "");
  if (Array.isArray(value)) return value.map(sanitizeValue);
  if (value && typeof value === "object") {
    for (const key of Object.keys(value)) {
      if (key === "__proto__" || key === "constructor" || key === "prototype") {
        delete value[key];
      } else {
        value[key] = sanitizeValue(value[key]);
      }
    }
  }
  return value;
};

app.use((req, res, next) => {
  if (req.body && typeof req.body === "object") sanitizeValue(req.body);
  if (req.params && typeof req.params === "object") sanitizeValue(req.params);
  if (req.query && typeof req.query === "object") sanitizeValue(req.query);
  next();
});

// General API rate limit (auth routes carry their own tighter limiter)
app.use(rateLimit({ windowMs: 15 * 60 * 1000, max: 300, standardHeaders: true, legacyHeaders: false }));

app.get("/", (req, res) => res.send("Crowdfunding Platform API is running (MySQL)"));
app.get("/health", (req, res) =>
  res.json({ status: "ok", database: "mysql", uptime: process.uptime(), timestamp: Date.now() })
);

app.use("/auth", authRoutes);
app.use("/users", userRoutes);
app.use("/campaigns", campaignRoutes);
app.use("/contributions", contributionRoutes);
app.use("/withdrawals", withdrawalRoutes);
app.use("/notifications", notificationRoutes);
app.use("/payments", paymentRoutes);
app.use("/admin", adminRoutes);
app.use("/reports", reportRoutes);
app.use("/contact", contactRoutes);
app.use("/billing", billingRoutes);
app.use("/engagement", engagementRoutes);

app.use((req, res) => res.status(404).json({ message: "Route not found" }));
app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({ message: err.message || "Something went wrong on the server" });
});

connectDB().then(() => {
  server.listen(port, () => console.log(`Server running on port ${port}`));
});
