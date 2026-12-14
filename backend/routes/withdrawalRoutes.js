import express from "express";
import { query } from "../config/db.js";
import { findUserByEmail } from "../utils/dbHelpers.js";
import { serializeWithdrawal } from "../utils/serializers.js";
import { verifyToken } from "../middleware/verifyToken.js";
import { verifyRole } from "../middleware/verifyRole.js";

const router = express.Router();
const MIN_WITHDRAW_CREDITS = 200;
const PLAN_FEE = { Free: 0.10, Pro: 0.05 };

// Creator: request a withdrawal (20 credits = $1 gross, minimum 200 credits raised).
// A platform fee is deducted based on the creator's plan (Free 10% / Pro 5%).
router.post("/", verifyToken, verifyRole("Creator"), async (req, res) => {
  try {
    const { creator_email, withdrawal_credit, payment_system, account_number } = req.body;
    const targetEmail = (creator_email || req.decoded.email).toLowerCase();
    const credits = Number(withdrawal_credit);

    if (!Number.isFinite(credits) || credits <= 0 || !payment_system || !account_number) {
      return res.status(400).json({ message: "Valid withdrawal details are required" });
    }

    const user = await findUserByEmail(targetEmail);
    if (!user) return res.status(404).json({ message: "Creator not found" });

    const raisedRows = await query(
      "SELECT COALESCE(SUM(amount_raised), 0) AS total_raised FROM campaigns WHERE creator_id = ?",
      [user.id]
    );
    const totalRaised = Number(raisedRows[0]?.total_raised || 0);

    if (totalRaised < MIN_WITHDRAW_CREDITS) {
      return res.status(400).json({ message: `You need at least ${MIN_WITHDRAW_CREDITS} credits raised to withdraw` });
    }
    if (credits > totalRaised) {
      return res.status(400).json({ message: "Insufficient credit" });
    }

    const plan = user.plan || "Free";
    const fee = PLAN_FEE[plan] ?? PLAN_FEE.Free;
    const grossAmount = credits / 20;
    const platformFee = Number((grossAmount * fee).toFixed(2));
    const netAmount = Number((grossAmount - platformFee).toFixed(2));

    const insertRes = await query(
      `INSERT INTO withdrawals (
        creator_id, withdrawal_credit, withdrawal_amount, gross_amount, platform_fee,
        plan_at_withdrawal, payment_system, account_number, status, withdraw_date
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', NOW())`,
      [user.id, credits, netAmount, grossAmount, platformFee, plan, payment_system, account_number]
    );

    const rows = await query(
      `SELECT w.*, u.email AS creator_email, u.name AS creator_name
       FROM withdrawals w
       INNER JOIN users u ON u.id = w.creator_id
       WHERE w.id = ? LIMIT 1`,
      [insertRes.insertId]
    );

    res.status(201).json(serializeWithdrawal(rows[0]));
  } catch (err) {
    res.status(500).json({ message: "Could not submit withdrawal request", error: err.message });
  }
});

// Creator: payment history
router.get("/", verifyToken, verifyRole("Creator"), async (req, res) => {
  try {
    const targetEmail = (req.query.email || req.decoded.email).toLowerCase();
    const rows = await query(
      `SELECT w.*, u.email AS creator_email, u.name AS creator_name
       FROM withdrawals w
       INNER JOIN users u ON u.id = w.creator_id
       WHERE u.email = ?
       ORDER BY w.withdraw_date DESC`,
      [targetEmail]
    );
    res.json(rows.map(serializeWithdrawal));
  } catch (err) {
    res.status(500).json({ message: "Failed to load withdrawals", error: err.message });
  }
});

export default router;
