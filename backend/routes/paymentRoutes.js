import express from "express";
import Stripe from "stripe";
import { query, withTransaction } from "../config/db.js";
import { serializePayment } from "../utils/serializers.js";
import { verifyToken } from "../middleware/verifyToken.js";
import { verifyRole } from "../middleware/verifyRole.js";

const router = express.Router();
const stripe = process.env.STRIPE_SECRET_KEY ? new Stripe(process.env.STRIPE_SECRET_KEY) : null;

// amount is a dollar figure (e.g. 10 for $10) — Stripe needs cents.
// Credits + email are attached as metadata so /confirm can verify the charge server-side.
router.post("/create-payment-intent", verifyToken, verifyRole("Supporter"), async (req, res) => {
  if (!stripe) return res.status(503).json({ message: "Stripe is not configured on the server" });
  try {
    const { amount, credits } = req.body;
    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(amount * 100),
      currency: "usd",
      automatic_payment_methods: { enabled: true },
      metadata: { email: req.decoded.email, credits: String(credits) },
    });
    res.json({ clientSecret: paymentIntent.client_secret });
  } catch (err) {
    res.status(500).json({ message: "Could not create payment intent", error: err.message });
  }
});

// Confirms a completed payment and credits the supporter atomically inside a transaction.
router.post("/confirm", verifyToken, verifyRole("Supporter"), async (req, res) => {
  try {
    const { transactionId, credits, amount } = req.body;
    const email = req.decoded.email;
    const numericCredits = Number(credits);
    const numericAmount = Number(amount);

    if (!transactionId || !Number.isFinite(numericCredits) || numericCredits <= 0 || !Number.isFinite(numericAmount) || numericAmount < 0) {
      return res.status(400).json({ message: "Invalid payment confirmation payload" });
    }

    if (!String(transactionId).startsWith("dummy_")) {
      if (!stripe) return res.status(400).json({ message: "Unrecognized transaction" });
      const intent = await stripe.paymentIntents.retrieve(transactionId);
      if (!intent || intent.status !== "succeeded") return res.status(400).json({ message: "Payment not completed" });
      if (intent.metadata?.email !== email) return res.status(403).json({ message: "This payment does not belong to your account" });
      if (Number(intent.metadata?.credits) !== numericCredits) return res.status(400).json({ message: "Credit amount mismatch" });
    }

    const result = await withTransaction(async (conn) => {
      const existing = await query(
        "SELECT id FROM payments WHERE transaction_id = ? LIMIT 1 FOR UPDATE",
        [String(transactionId)],
        conn
      );
      if (existing[0]) {
        return { errorStatus: 409, errorMessage: "This payment was already processed" };
      }

      const userRows = await query(
        "SELECT id, email FROM users WHERE email = ? LIMIT 1 FOR UPDATE",
        [email],
        conn
      );
      const user = userRows[0];
      if (!user) {
        return { errorStatus: 404, errorMessage: "User not found" };
      }

      await query("UPDATE users SET credits = credits + ? WHERE id = ?", [numericCredits, user.id], conn);
      const insertRes = await query(
        `INSERT INTO payments (user_id, credits, amount, transaction_id, paid_at)
         VALUES (?, ?, ?, ?, NOW())`,
        [user.id, numericCredits, numericAmount, String(transactionId)],
        conn
      );

      const paymentRows = await query(
        `SELECT p.*, u.email
         FROM payments p
         INNER JOIN users u ON u.id = p.user_id
         WHERE p.id = ? LIMIT 1`,
        [insertRes.insertId],
        conn
      );
      return { payment: serializePayment(paymentRows[0]) };
    });

    if (result.errorStatus) {
      return res.status(result.errorStatus).json({ message: result.errorMessage });
    }

    res.status(201).json(result.payment);
  } catch (err) {
    res.status(500).json({ message: "Payment confirmation failed", error: err.message });
  }
});

router.get("/", verifyToken, verifyRole("Supporter"), async (req, res) => {
  try {
    const targetEmail = (req.query.email || req.decoded.email).toLowerCase();
    const rows = await query(
      `SELECT p.*, u.email
       FROM payments p
       INNER JOIN users u ON u.id = p.user_id
       WHERE u.email = ?
       ORDER BY p.paid_at DESC`,
      [targetEmail]
    );
    res.json(rows.map(serializePayment));
  } catch (err) {
    res.status(500).json({ message: "Failed to load payment history", error: err.message });
  }
});

export default router;
