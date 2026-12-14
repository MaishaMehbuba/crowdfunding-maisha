import express from "express";
import { query, withTransaction } from "../config/db.js";
import { CAMPAIGN_SELECT_SQL, findCampaignById, findUserByEmail, parseId, resolveCategoryId } from "../utils/dbHelpers.js";
import { serializeCampaign } from "../utils/serializers.js";
import { verifyToken } from "../middleware/verifyToken.js";
import { verifyRole } from "../middleware/verifyRole.js";
import { notify } from "../utils/notify.js";
import { sendEmail, emailTemplates } from "../utils/email.js";

const router = express.Router();

// Public: approved campaigns with deadline not passed, supports category + search
router.get("/", async (req, res) => {
  try {
    const { category, search } = req.query;
    const conditions = ["c.status = 'approved'", "c.deadline >= NOW()"];
    const params = [];

    if (category) {
      conditions.push("cc.name = ?");
      params.push(category);
    }
    if (search) {
      conditions.push("c.campaign_title LIKE ?");
      params.push(`%${search}%`);
    }

    const rows = await query(
      `${CAMPAIGN_SELECT_SQL} WHERE ${conditions.join(" AND ")} ORDER BY c.created_at DESC`,
      params
    );
    res.json(rows.map(serializeCampaign));
  } catch (err) {
    res.status(500).json({ message: "Failed to load campaigns", error: err.message });
  }
});

// Public: top 6 funded campaigns
router.get("/top", async (req, res) => {
  try {
    const rows = await query(
      `${CAMPAIGN_SELECT_SQL} WHERE c.status = 'approved' ORDER BY c.amount_raised DESC LIMIT 6`
    );
    res.json(rows.map(serializeCampaign));
  } catch (err) {
    res.status(500).json({ message: "Failed to load top campaigns", error: err.message });
  }
});

// Creator: campaigns they launched, newest deadline first
router.get("/mine", verifyToken, verifyRole("Creator"), async (req, res) => {
  try {
    const targetEmail = (req.query.email || req.decoded.email).toLowerCase();
    const rows = await query(
      `${CAMPAIGN_SELECT_SQL} WHERE u.email = ? ORDER BY c.deadline DESC`,
      [targetEmail]
    );
    res.json(rows.map(serializeCampaign));
  } catch (err) {
    res.status(500).json({ message: "Failed to load your campaigns", error: err.message });
  }
});

// Creator: home stats (total, active, raised)
router.get("/stats", verifyToken, verifyRole("Creator"), async (req, res) => {
  try {
    const email = (req.query.email || req.decoded.email).toLowerCase();
    const rows = await query(
      `SELECT
         COUNT(*) AS total,
         COALESCE(SUM(CASE WHEN c.deadline >= NOW() THEN 1 ELSE 0 END), 0) AS active,
         COALESCE(SUM(c.amount_raised), 0) AS raised
       FROM campaigns c
       INNER JOIN users u ON u.id = c.creator_id
       WHERE u.email = ?`,
      [email]
    );
    const stats = rows[0] || { total: 0, active: 0, raised: 0 };
    res.json({
      total: Number(stats.total),
      active: Number(stats.active),
      raised: Number(stats.raised),
    });
  } catch (err) {
    res.status(500).json({ message: "Failed to load stats", error: err.message });
  }
});

// Admin: campaigns pending approval
router.get("/pending", verifyToken, verifyRole("Admin"), async (req, res) => {
  try {
    const rows = await query(
      `${CAMPAIGN_SELECT_SQL} WHERE c.status = 'pending' ORDER BY c.created_at ASC`
    );
    res.json(rows.map(serializeCampaign));
  } catch (err) {
    res.status(500).json({ message: "Failed to load pending campaigns", error: err.message });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const campaign = await findCampaignById(req.params.id);
    if (!campaign) return res.status(404).json({ message: "Campaign not found" });
    res.json(campaign);
  } catch (err) {
    res.status(500).json({ message: "Failed to load campaign", error: err.message });
  }
});

// Creator: submit a new campaign (goes live only after admin approval)
router.post("/", verifyToken, verifyRole("Creator"), async (req, res) => {
  try {
    const {
      campaign_title,
      campaign_story,
      category,
      funding_goal,
      minimum_Contribution,
      deadline,
      reward_info,
      campaign_image_url,
    } = req.body;

    if (!campaign_title || !campaign_story || !category || !funding_goal || !minimum_Contribution || !deadline || !reward_info || !campaign_image_url) {
      return res.status(400).json({ message: "Missing required campaign fields" });
    }

    const creator = await findUserByEmail(req.decoded.email);
    if (!creator) return res.status(404).json({ message: "Creator account not found" });

    const categoryId = await resolveCategoryId(category);
    if (!categoryId) return res.status(400).json({ message: "Invalid category" });

    const parsedDeadline = new Date(deadline);
    if (Number.isNaN(parsedDeadline.getTime())) {
      return res.status(400).json({ message: "Invalid deadline date" });
    }

    const result = await query(
      `INSERT INTO campaigns (
        creator_id, category_id, campaign_title, campaign_story, funding_goal,
        minimum_contribution, deadline, reward_info, campaign_image_url, amount_raised, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 'pending')`,
      [
        creator.id,
        categoryId,
        campaign_title.trim(),
        campaign_story.trim(),
        Number(funding_goal),
        Number(minimum_Contribution),
        parsedDeadline,
        reward_info.trim(),
        campaign_image_url.trim(),
      ]
    );

    const created = await findCampaignById(result.insertId);
    res.status(201).json(created);
  } catch (err) {
    res.status(500).json({ message: "Could not create campaign", error: err.message });
  }
});

// Creator: update their own campaign's editable fields
router.patch("/:id", verifyToken, verifyRole("Creator"), async (req, res) => {
  try {
    const id = parseId(req.params.id);
    if (!id) return res.status(404).json({ message: "Campaign not found" });

    const { campaign_title, campaign_story, reward_info } = req.body;
    const creator = await findUserByEmail(req.decoded.email);
    if (!creator) return res.status(404).json({ message: "Creator not found" });

    const result = await query(
      `UPDATE campaigns
       SET campaign_title = COALESCE(?, campaign_title),
           campaign_story = COALESCE(?, campaign_story),
           reward_info = COALESCE(?, reward_info)
       WHERE id = ? AND creator_id = ?`,
      [campaign_title ?? null, campaign_story ?? null, reward_info ?? null, id, creator.id]
    );

    if (result.affectedRows === 0) return res.status(404).json({ message: "Campaign not found" });
    const updated = await findCampaignById(id);
    res.json(updated);
  } catch (err) {
    res.status(500).json({ message: "Could not update campaign", error: err.message });
  }
});

// Admin: approve / reject a pending campaign
router.patch("/:id/approve", verifyToken, verifyRole("Admin"), async (req, res) => {
  try {
    const id = parseId(req.params.id);
    if (!id) return res.status(404).json({ message: "Campaign not found" });

    const result = await query("UPDATE campaigns SET status = 'approved' WHERE id = ?", [id]);
    if (result.affectedRows === 0) return res.status(404).json({ message: "Campaign not found" });

    const campaign = await findCampaignById(id);
    await notify(`Your campaign "${campaign.campaign_title}" was approved`, campaign.creator_email, "/dashboard/my-campaigns");
    await sendEmail({
      to: campaign.creator_email,
      subject: "Campaign approved — Founded",
      html: emailTemplates.campaignStatus(campaign.campaign_title, "approved"),
    });
    res.json(campaign);
  } catch (err) {
    res.status(500).json({ message: "Could not approve campaign", error: err.message });
  }
});

router.patch("/:id/reject", verifyToken, verifyRole("Admin"), async (req, res) => {
  try {
    const id = parseId(req.params.id);
    if (!id) return res.status(404).json({ message: "Campaign not found" });

    const result = await query("UPDATE campaigns SET status = 'rejected' WHERE id = ?", [id]);
    if (result.affectedRows === 0) return res.status(404).json({ message: "Campaign not found" });

    const campaign = await findCampaignById(id);
    await notify(`Your campaign "${campaign.campaign_title}" was rejected`, campaign.creator_email, "/dashboard/my-campaigns");
    await sendEmail({
      to: campaign.creator_email,
      subject: "Campaign rejected — Founded",
      html: emailTemplates.campaignStatus(campaign.campaign_title, "rejected"),
    });
    res.json(campaign);
  } catch (err) {
    res.status(500).json({ message: "Could not reject campaign", error: err.message });
  }
});

// Creator: delete their own campaign, refunding any approved supporters in a transaction
router.delete("/:id", verifyToken, verifyRole("Creator"), async (req, res) => {
  try {
    const id = parseId(req.params.id);
    if (!id) return res.status(404).json({ message: "Campaign not found" });

    const found = await withTransaction(async (conn) => {
      const rows = await query(
        `SELECT c.id
         FROM campaigns c
         INNER JOIN users u ON u.id = c.creator_id
         WHERE c.id = ? AND u.email = ?
         LIMIT 1 FOR UPDATE`,
        [id, req.decoded.email],
        conn
      );
      if (!rows[0]) return false;

      const approvedContributions = await query(
        `SELECT supporter_id, contribution_amount
         FROM contributions
         WHERE campaign_id = ? AND status = 'approved'
         FOR UPDATE`,
        [id],
        conn
      );

      for (const c of approvedContributions) {
        await query(
          "UPDATE users SET credits = credits + ? WHERE id = ?",
          [Number(c.contribution_amount), c.supporter_id],
          conn
        );
      }

      await query("DELETE FROM contributions WHERE campaign_id = ?", [id], conn);
      await query("DELETE FROM campaigns WHERE id = ?", [id], conn);
      return true;
    });

    if (!found) return res.status(404).json({ message: "Campaign not found" });
    res.json({ message: "Campaign deleted and supporters refunded" });
  } catch (err) {
    res.status(500).json({ message: "Could not delete campaign", error: err.message });
  }
});

export default router;
