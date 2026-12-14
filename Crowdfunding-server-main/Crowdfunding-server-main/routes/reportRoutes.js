import express from "express";
import { query } from "../config/db.js";
import { findUserByEmail, parseId } from "../utils/dbHelpers.js";
import { serializeReport } from "../utils/serializers.js";
import { verifyToken } from "../middleware/verifyToken.js";
import { verifyRole } from "../middleware/verifyRole.js";

const router = express.Router();

// Supporter: report a campaign as suspicious/fraudulent
router.post("/", verifyToken, verifyRole("Supporter"), async (req, res) => {
  try {
    const { campaign_id, reason } = req.body;
    const campaignId = parseId(campaign_id);
    if (!campaignId || !String(reason || "").trim()) {
      return res.status(400).json({ message: "Campaign ID and reason are required" });
    }

    const reporter = await findUserByEmail(req.decoded.email);
    if (!reporter) return res.status(404).json({ message: "User not found" });

    const campRows = await query("SELECT id FROM campaigns WHERE id = ? LIMIT 1", [campaignId]);
    if (!campRows[0]) return res.status(404).json({ message: "Campaign not found" });

    const insertRes = await query(
      "INSERT INTO reports (campaign_id, reporter_id, reason, reported_at) VALUES (?, ?, ?, NOW())",
      [campaignId, reporter.id, String(reason).trim()]
    );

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
       WHERE r.id = ? LIMIT 1`,
      [insertRes.insertId]
    );
    res.status(201).json(serializeReport(rows[0]));
  } catch (err) {
    res.status(500).json({ message: "Failed to submit report", error: err.message });
  }
});

export default router;
