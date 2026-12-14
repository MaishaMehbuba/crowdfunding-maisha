import express from "express";
import { query, withTransaction } from "../config/db.js";
import {
  CAMPAIGN_SELECT_SQL,
  USER_SELECT_SQL,
  getSerializedUserById,
  parseId,
} from "../utils/dbHelpers.js";
import {
  serializeAuditLog,
  serializeCampaign,
  serializeReport,
  serializeUser,
  serializeWithdrawal,
} from "../utils/serializers.js";
import { verifyToken } from "../middleware/verifyToken.js";
import { verifyRole } from "../middleware/verifyRole.js";
import { notify } from "../utils/notify.js";
import { logAudit } from "../utils/audit.js";
import { sendEmail, emailTemplates } from "../utils/email.js";

const router = express.Router();
router.use(verifyToken, verifyRole("Admin"));

// Admin home stats
router.get("/stats", async (req, res) => {
  try {
    const [userStats] = await query(
      `SELECT
         COALESCE(SUM(CASE WHEN role = 'Supporter' THEN 1 ELSE 0 END), 0) AS supporters,
         COALESCE(SUM(CASE WHEN role = 'Creator' THEN 1 ELSE 0 END), 0) AS creators,
         COALESCE(SUM(credits), 0) AS totalCredits
       FROM users`
    );
    const [paymentStats] = await query("SELECT COUNT(*) AS totalPayments FROM payments");

    res.json({
      supporters: Number(userStats?.supporters || 0),
      creators: Number(userStats?.creators || 0),
      totalCredits: Number(userStats?.totalCredits || 0),
      totalPayments: Number(paymentStats?.totalPayments || 0),
    });
  } catch (err) {
    res.status(500).json({ message: "Failed to load admin stats", error: err.message });
  }
});

// Admin analytics — aggregated directly from MySQL
router.get("/analytics", async (req, res) => {
  try {
    const usersByRoleRows = await query(
      "SELECT role AS name, COUNT(*) AS value FROM users GROUP BY role"
    );
    const campaignsByStatusRows = await query(
      "SELECT status AS name, COUNT(*) AS value FROM campaigns GROUP BY status"
    );
    const topCategoriesRows = await query(
      `SELECT
         cc.name AS name,
         COALESCE(SUM(c.amount_raised), 0) AS raised,
         COUNT(c.id) AS campaigns
       FROM campaigns c
       INNER JOIN campaign_categories cc ON cc.id = c.category_id
       GROUP BY cc.id, cc.name
       ORDER BY raised DESC
       LIMIT 6`
    );
    const signupsRows = await query(
      `SELECT
         DATE_FORMAT(created_at, '%Y-%m') AS month,
         COUNT(*) AS signups
       FROM users
       WHERE created_at >= DATE_FORMAT(DATE_SUB(NOW(), INTERVAL 5 MONTH), '%Y-%m-01')
       GROUP BY DATE_FORMAT(created_at, '%Y-%m')
       ORDER BY month ASC`
    );

    res.json({
      usersByRole: usersByRoleRows.map((r) => ({ name: r.name, value: Number(r.value) })),
      campaignsByStatus: campaignsByStatusRows.map((r) => ({ name: r.name, value: Number(r.value) })),
      topCategories: topCategoriesRows.map((r) => ({
        name: r.name,
        raised: Number(r.raised),
        campaigns: Number(r.campaigns),
      })),
      monthlySignups: signupsRows.map((r) => ({ month: r.month, signups: Number(r.signups) })),
    });
  } catch (err) {
    res.status(500).json({ message: "Failed to load analytics", error: err.message });
  }
});

// Recent audit trail — admin actions across the platform
router.get("/audit-log", async (req, res) => {
  try {
    const rows = await query("SELECT * FROM audit_logs ORDER BY logged_at DESC LIMIT 100");
    res.json(rows.map(serializeAuditLog));
  } catch (err) {
    res.status(500).json({ message: "Failed to load audit log", error: err.message });
  }
});

// Manage Users
router.get("/users", async (req, res) => {
  try {
    const rows = await query(`${USER_SELECT_SQL} ORDER BY u.created_at DESC`);
    res.json(rows.map(serializeUser));
  } catch (err) {
    res.status(500).json({ message: "Failed to load users", error: err.message });
  }
});

router.delete("/users/:id", async (req, res) => {
  try {
    const id = parseId(req.params.id);
    if (!id) return res.status(404).json({ message: "User not found" });

    const existing = await getSerializedUserById(id);
    await query("DELETE FROM users WHERE id = ?", [id]);
    await logAudit(req, "user_remove", String(id), existing?.email || "");
    res.json({ message: "User removed" });
  } catch (err) {
    res.status(500).json({ message: "Failed to remove user", error: err.message });
  }
});

router.patch("/users/:id/role", async (req, res) => {
  try {
    const id = parseId(req.params.id);
    const { role } = req.body;
    if (!id) return res.status(404).json({ message: "User not found" });
    if (!["Supporter", "Creator", "Admin"].includes(role)) {
      return res.status(400).json({ message: "Invalid role" });
    }

    const user = await withTransaction(async (conn) => {
      const resUpdate = await query("UPDATE users SET role = ? WHERE id = ?", [role, id], conn);
      if (resUpdate.affectedRows === 0) return null;

      if (role === "Creator") {
        await query(
          "INSERT IGNORE INTO creator_subscriptions (user_id, plan, status) VALUES (?, 'Free', 'inactive')",
          [id],
          conn
        );
      }
      return getSerializedUserById(id, conn);
    });

    if (!user) return res.status(404).json({ message: "User not found" });
    await logAudit(req, "role_change", String(id), `${user.email} -> ${role}`);
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: "Failed to update user role", error: err.message });
  }
});

// Manage Campaigns
router.get("/campaigns", async (req, res) => {
  try {
    const rows = await query(`${CAMPAIGN_SELECT_SQL} ORDER BY c.created_at DESC`);
    res.json(rows.map(serializeCampaign));
  } catch (err) {
    res.status(500).json({ message: "Failed to load campaigns", error: err.message });
  }
});

router.delete("/campaigns/:id", async (req, res) => {
  try {
    const id = parseId(req.params.id);
    if (!id) return res.status(404).json({ message: "Campaign not found" });

    const existing = await query("SELECT campaign_title FROM campaigns WHERE id = ? LIMIT 1", [id]);
    await query("DELETE FROM campaigns WHERE id = ?", [id]);
    await logAudit(req, "campaign_delete", String(id), existing[0]?.campaign_title || "");
    res.json({ message: "Campaign deleted" });
  } catch (err) {
    res.status(500).json({ message: "Failed to delete campaign", error: err.message });
  }
});

// Withdrawal Requests
router.get("/withdrawals/pending", async (req, res) => {
  try {
    const rows = await query(
      `SELECT w.*, u.email AS creator_email, u.name AS creator_name
       FROM withdrawals w
       INNER JOIN users u ON u.id = w.creator_id
       WHERE w.status = 'pending'
       ORDER BY w.withdraw_date ASC`
    );
    res.json(rows.map(serializeWithdrawal));
  } catch (err) {
    res.status(500).json({ message: "Failed to load pending withdrawals", error: err.message });
  }
});

router.patch("/withdrawals/:id/approve", async (req, res) => {
  try {
    const id = parseId(req.params.id);
    if (!id) return res.status(404).json({ message: "Withdrawal not found" });

    const result = await withTransaction(async (conn) => {
      const rows = await query(
        `SELECT w.*, u.email AS creator_email, u.name AS creator_name
         FROM withdrawals w
         INNER JOIN users u ON u.id = w.creator_id
         WHERE w.id = ?
         LIMIT 1 FOR UPDATE`,
        [id],
        conn
      );
      const w = rows[0];
      if (!w) return { errorStatus: 404, errorMessage: "Withdrawal not found" };
      if (w.status !== "pending") {
        return { errorStatus: 409, errorMessage: "Withdrawal is already approved" };
      }

      await query(
        "UPDATE withdrawals SET status = 'approved', approved_at = NOW() WHERE id = ?",
        [id],
        conn
      );

      // Decrease the creator's raised credits across their campaigns (oldest first)
      let remaining = Number(w.withdrawal_credit);
      const campaigns = await query(
        `SELECT id, amount_raised
         FROM campaigns
         WHERE creator_id = ? AND amount_raised > 0
         ORDER BY created_at ASC
         FOR UPDATE`,
        [w.creator_id],
        conn
      );

      for (const c of campaigns) {
        if (remaining <= 0) break;
        const deduct = Math.min(Number(c.amount_raised), remaining);
        await query(
          "UPDATE campaigns SET amount_raised = amount_raised - ? WHERE id = ?",
          [deduct, c.id],
          conn
        );
        remaining -= deduct;
      }

      const updatedRows = await query(
        `SELECT w.*, u.email AS creator_email, u.name AS creator_name
         FROM withdrawals w
         INNER JOIN users u ON u.id = w.creator_id
         WHERE w.id = ? LIMIT 1`,
        [id],
        conn
      );
      return { withdrawal: serializeWithdrawal(updatedRows[0]) };
    });

    if (result.errorStatus) {
      return res.status(result.errorStatus).json({ message: result.errorMessage });
    }

    const withdrawal = result.withdrawal;
    await notify(
      `Your withdrawal of ${withdrawal.withdrawal_credit} credits ($${withdrawal.withdrawal_amount}) was approved`,
      withdrawal.creator_email,
      "/dashboard/creator-payment-history"
    );
    await sendEmail({
      to: withdrawal.creator_email,
      subject: "Withdrawal approved — Founded",
      html: emailTemplates.withdrawalApproved(withdrawal.withdrawal_credit, withdrawal.withdrawal_amount),
    });
    await logAudit(
      req,
      "withdrawal_approve",
      String(withdrawal._id),
      `${withdrawal.creator_email} — ${withdrawal.withdrawal_credit} credits`
    );

    res.json(withdrawal);
  } catch (err) {
    res.status(500).json({ message: "Failed to approve withdrawal", error: err.message });
  }
});

// Reports
router.get("/reports", async (req, res) => {
  try {
    const rows = await query(
      `SELECT
         r.id,
         r.campaign_id,
         r.reason,
         r.reported_at,
         c.campaign_title,
         u.name AS reporter_name,
         u.email AS reporter_email
       FROM reports r
       INNER JOIN campaigns c ON c.id = r.campaign_id
       INNER JOIN users u ON u.id = r.reporter_id
       ORDER BY r.reported_at DESC`
    );
    res.json(rows.map(serializeReport));
  } catch (err) {
    res.status(500).json({ message: "Failed to load reports", error: err.message });
  }
});

router.patch("/reports/:id/suspend", async (req, res) => {
  try {
    const id = parseId(req.params.id);
    if (!id) return res.status(404).json({ message: "Report not found" });

    const rows = await query(
      `SELECT r.id, r.campaign_id, c.campaign_title
       FROM reports r
       INNER JOIN campaigns c ON c.id = r.campaign_id
       WHERE r.id = ? LIMIT 1`,
      [id]
    );
    const report = rows[0];
    if (!report) return res.status(404).json({ message: "Report not found" });

    await query("UPDATE campaigns SET status = 'suspended' WHERE id = ?", [report.campaign_id]);
    await logAudit(req, "campaign_suspend", String(report.campaign_id), report.campaign_title);
    res.json({ message: "Campaign suspended" });
  } catch (err) {
    res.status(500).json({ message: "Failed to suspend campaign", error: err.message });
  }
});

export default router;
