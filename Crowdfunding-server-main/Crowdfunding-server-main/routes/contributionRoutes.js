import express from "express";
import { query, withTransaction } from "../config/db.js";
import { parseId } from "../utils/dbHelpers.js";
import { serializeContribution } from "../utils/serializers.js";
import { verifyToken } from "../middleware/verifyToken.js";
import { verifyRole } from "../middleware/verifyRole.js";
import { notify } from "../utils/notify.js";
import { sendEmail, emailTemplates } from "../utils/email.js";

const router = express.Router();

const CONTRIBUTION_SELECT_SQL = `
  SELECT
    ct.id,
    ct.campaign_id,
    ct.supporter_id,
    ct.contribution_amount,
    ct.status,
    ct.contributed_at,
    c.campaign_title,
    s.email AS supporter_email,
    s.name AS supporter_name,
    cr.name AS creator_name,
    cr.email AS creator_email
  FROM contributions ct
  INNER JOIN campaigns c ON c.id = ct.campaign_id
  INNER JOIN users s ON s.id = ct.supporter_id
  INNER JOIN users cr ON cr.id = c.creator_id
`;

// Supporter: home stats
router.get("/stats", verifyToken, verifyRole("Supporter"), async (req, res) => {
  try {
    const email = (req.query.email || req.decoded.email).toLowerCase();
    const rows = await query(
      `SELECT
         COUNT(*) AS total,
         COALESCE(SUM(CASE WHEN ct.status = 'pending' THEN 1 ELSE 0 END), 0) AS pending,
         COALESCE(SUM(CASE WHEN ct.status = 'approved' THEN ct.contribution_amount ELSE 0 END), 0) AS contributed
       FROM contributions ct
       INNER JOIN users s ON s.id = ct.supporter_id
       WHERE s.email = ?`,
      [email]
    );
    const stats = rows[0] || { total: 0, pending: 0, contributed: 0 };
    res.json({
      total: Number(stats.total),
      pending: Number(stats.pending),
      contributed: Number(stats.contributed),
    });
  } catch (err) {
    res.status(500).json({ message: "Failed to load contribution stats", error: err.message });
  }
});

// Creator: pending contributions across their campaigns, for review
router.get("/pending", verifyToken, verifyRole("Creator"), async (req, res) => {
  try {
    const email = (req.query.email || req.decoded.email).toLowerCase();
    const rows = await query(
      `${CONTRIBUTION_SELECT_SQL}
       WHERE cr.email = ? AND ct.status = 'pending'
       ORDER BY ct.contributed_at ASC`,
      [email]
    );
    res.json(rows.map(serializeContribution));
  } catch (err) {
    res.status(500).json({ message: "Failed to load pending contributions", error: err.message });
  }
});

// Supporter: list own contributions (paginated), optionally filtered by status
router.get("/", verifyToken, verifyRole("Supporter"), async (req, res) => {
  try {
    const { email, status, page, limit } = req.query;
    const targetEmail = (email || req.decoded.email).toLowerCase();
    const conditions = ["s.email = ?"];
    const params = [targetEmail];

    if (status) {
      conditions.push("ct.status = ?");
      params.push(status);
    }

    const whereClause = conditions.join(" AND ");
    if (page && limit) {
      const p = Math.max(1, Number.parseInt(page, 10) || 1);
      const l = Math.max(1, Math.min(100, Number.parseInt(limit, 10) || 10));
      const offset = (p - 1) * l;

      const countRows = await query(
        `SELECT COUNT(*) AS total
         FROM contributions ct
         INNER JOIN users s ON s.id = ct.supporter_id
         WHERE ${whereClause}`,
        params
      );
      const itemRows = await query(
        `${CONTRIBUTION_SELECT_SQL}
         WHERE ${whereClause}
         ORDER BY ct.contributed_at DESC
         LIMIT ? OFFSET ?`,
        [...params, l, offset]
      );
      return res.json({
        items: itemRows.map(serializeContribution),
        total: Number(countRows[0]?.total || 0),
      });
    }

    const rows = await query(
      `${CONTRIBUTION_SELECT_SQL} WHERE ${whereClause} ORDER BY ct.contributed_at DESC`,
      params
    );
    res.json(rows.map(serializeContribution));
  } catch (err) {
    res.status(500).json({ message: "Failed to load contributions", error: err.message });
  }
});

// Supporter: pledge credits toward a campaign (transactional)
router.post("/", verifyToken, verifyRole("Supporter"), async (req, res) => {
  try {
    const { campaign_id, Contribution_amount } = req.body;
    const campaignId = parseId(campaign_id);
    const amount = Number(Contribution_amount);

    if (!campaignId || !Number.isFinite(amount) || amount <= 0) {
      return res.status(400).json({ message: "Valid campaign and positive amount are required" });
    }

    const result = await withTransaction(async (conn) => {
      const campRows = await query(
        `SELECT c.id, c.campaign_title, c.minimum_contribution, c.status, u.email AS creator_email
         FROM campaigns c
         INNER JOIN users u ON u.id = c.creator_id
         WHERE c.id = ?
         LIMIT 1 FOR UPDATE`,
        [campaignId],
        conn
      );
      const campaign = campRows[0];
      if (!campaign || campaign.status !== "approved") {
        return { errorStatus: 404, errorMessage: "Campaign not available" };
      }
      if (amount < Number(campaign.minimum_contribution)) {
        return {
          errorStatus: 400,
          errorMessage: `Minimum contribution is ${Number(campaign.minimum_contribution)} credits`,
        };
      }

      const supporterRows = await query(
        "SELECT id, name, email, credits FROM users WHERE email = ? LIMIT 1 FOR UPDATE",
        [req.decoded.email],
        conn
      );
      const supporter = supporterRows[0];
      if (!supporter || Number(supporter.credits) < amount) {
        return { errorStatus: 400, errorMessage: "Insufficient credits" };
      }

      await query("UPDATE users SET credits = credits - ? WHERE id = ?", [amount, supporter.id], conn);
      const insertRes = await query(
        `INSERT INTO contributions (campaign_id, supporter_id, contribution_amount, status, contributed_at)
         VALUES (?, ?, ?, 'pending', NOW())`,
        [campaign.id, supporter.id, amount],
        conn
      );

      const createdRows = await query(
        `${CONTRIBUTION_SELECT_SQL} WHERE ct.id = ? LIMIT 1`,
        [insertRes.insertId],
        conn
      );
      return {
        contribution: serializeContribution(createdRows[0]),
        supporterName: supporter.name,
        campaignTitle: campaign.campaign_title,
        creatorEmail: campaign.creator_email,
      };
    });

    if (result.errorStatus) {
      return res.status(result.errorStatus).json({ message: result.errorMessage });
    }

    await notify(
      `${result.supporterName} pledged ${amount} credits to ${result.campaignTitle}`,
      result.creatorEmail,
      "/dashboard/creator-home"
    );

    res.status(201).json(result.contribution);
  } catch (err) {
    res.status(500).json({ message: "Could not submit contribution", error: err.message });
  }
});

// Creator: approve a contribution — adds credits to the campaign's raised total (transactional)
router.patch("/:id/approve", verifyToken, verifyRole("Creator"), async (req, res) => {
  try {
    const id = parseId(req.params.id);
    if (!id) return res.status(404).json({ message: "Contribution not found" });

    const result = await withTransaction(async (conn) => {
      const rows = await query(
        `${CONTRIBUTION_SELECT_SQL}
         WHERE ct.id = ? AND cr.email = ?
         LIMIT 1 FOR UPDATE`,
        [id, req.decoded.email],
        conn
      );
      const row = rows[0];
      if (!row) return { errorStatus: 404, errorMessage: "Contribution not found" };
      if (row.status !== "pending") {
        return { errorStatus: 409, errorMessage: `Contribution is already ${row.status}` };
      }

      await query("UPDATE contributions SET status = 'approved' WHERE id = ?", [id], conn);
      await query(
        "UPDATE campaigns SET amount_raised = amount_raised + ? WHERE id = ?",
        [Number(row.contribution_amount), row.campaign_id],
        conn
      );

      const updatedRows = await query(`${CONTRIBUTION_SELECT_SQL} WHERE ct.id = ? LIMIT 1`, [id], conn);
      return { contribution: serializeContribution(updatedRows[0]) };
    });

    if (result.errorStatus) {
      return res.status(result.errorStatus).json({ message: result.errorMessage });
    }

    const contribution = result.contribution;
    await notify(
      `Your contribution of ${contribution.Contribution_amount} credits to ${contribution.campaign_title} was approved by ${contribution.creator_name}`,
      contribution.Supporter_email,
      "/dashboard/supporter-home"
    );
    await sendEmail({
      to: contribution.Supporter_email,
      subject: "Contribution approved — Founded",
      html: emailTemplates.contributionApproved(contribution.campaign_title, contribution.Contribution_amount),
    });

    res.json(contribution);
  } catch (err) {
    res.status(500).json({ message: "Could not approve contribution", error: err.message });
  }
});

// Creator: reject a contribution — refunds the supporter (transactional)
router.patch("/:id/reject", verifyToken, verifyRole("Creator"), async (req, res) => {
  try {
    const id = parseId(req.params.id);
    if (!id) return res.status(404).json({ message: "Contribution not found" });

    const result = await withTransaction(async (conn) => {
      const rows = await query(
        `${CONTRIBUTION_SELECT_SQL}
         WHERE ct.id = ? AND cr.email = ?
         LIMIT 1 FOR UPDATE`,
        [id, req.decoded.email],
        conn
      );
      const row = rows[0];
      if (!row) return { errorStatus: 404, errorMessage: "Contribution not found" };
      if (row.status !== "pending") {
        return { errorStatus: 409, errorMessage: `Contribution is already ${row.status}` };
      }

      await query("UPDATE contributions SET status = 'rejected' WHERE id = ?", [id], conn);
      await query(
        "UPDATE users SET credits = credits + ? WHERE id = ?",
        [Number(row.contribution_amount), row.supporter_id],
        conn
      );

      const updatedRows = await query(`${CONTRIBUTION_SELECT_SQL} WHERE ct.id = ? LIMIT 1`, [id], conn);
      return { contribution: serializeContribution(updatedRows[0]) };
    });

    if (result.errorStatus) {
      return res.status(result.errorStatus).json({ message: result.errorMessage });
    }

    const contribution = result.contribution;
    await notify(
      `Your contribution of ${contribution.Contribution_amount} credits to ${contribution.campaign_title} was rejected by ${contribution.creator_name}`,
      contribution.Supporter_email,
      "/dashboard/supporter-home"
    );
    await sendEmail({
      to: contribution.Supporter_email,
      subject: "Contribution rejected — Founded",
      html: emailTemplates.contributionRejected(contribution.campaign_title, contribution.Contribution_amount),
    });

    res.json(contribution);
  } catch (err) {
    res.status(500).json({ message: "Could not reject contribution", error: err.message });
  }
});

export default router;
