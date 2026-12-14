import express from "express";
import { query, withTransaction } from "../config/db.js";
import {
  CAMPAIGN_SELECT_SQL,
  findUserByEmail,
  parseId,
} from "../utils/dbHelpers.js";
import {
  serializeCampaign,
  serializeCampaignComment,
  serializeCampaignUpdate,
  serializeCreatorVerification,
  serializeSupportTicket,
} from "../utils/serializers.js";
import { verifyToken } from "../middleware/verifyToken.js";
import { verifyRole } from "../middleware/verifyRole.js";

const router = express.Router();
const emit = (req, event, payload) => req.app.get("io")?.emit(event, payload);

const loadReactionsForComments = async (commentIds, conn = null) => {
  const map = new Map();
  if (!commentIds.length) return map;

  const placeholders = commentIds.map(() => "?").join(", ");
  const rows = await query(
    `SELECT cr.comment_id, u.email, cr.reaction_type AS type
     FROM comment_reactions cr
     INNER JOIN users u ON u.id = cr.user_id
     WHERE cr.comment_id IN (${placeholders})`,
    commentIds,
    conn
  );
  for (const r of rows) {
    if (!map.has(r.comment_id)) map.set(r.comment_id, []);
    map.get(r.comment_id).push({ email: r.email, type: r.type });
  }
  return map;
};

const loadRepliesForTickets = async (ticketIds, conn = null) => {
  const map = new Map();
  if (!ticketIds.length) return map;

  const placeholders = ticketIds.map(() => "?").join(", ");
  const rows = await query(
    `SELECT r.id, r.ticket_id, u.email AS authorEmail, r.message, r.created_at AS createdAt
     FROM support_ticket_replies r
     INNER JOIN users u ON u.id = r.author_id
     WHERE r.ticket_id IN (${placeholders})
     ORDER BY r.created_at ASC`,
    ticketIds,
    conn
  );
  for (const r of rows) {
    if (!map.has(r.ticket_id)) map.set(r.ticket_id, []);
    map.get(r.ticket_id).push({
      _id: r.id,
      id: r.id,
      authorEmail: r.authorEmail,
      message: r.message,
      createdAt: r.createdAt,
    });
  }
  return map;
};

// Campaign updates
router.get("/campaigns/:id/updates", async (req, res) => {
  try {
    const campaignId = parseId(req.params.id);
    if (!campaignId) return res.json([]);

    const rows = await query(
      `SELECT cu.*, u.email AS author_email
       FROM campaign_updates cu
       INNER JOIN users u ON u.id = cu.author_id
       WHERE cu.campaign_id = ?
       ORDER BY cu.created_at DESC`,
      [campaignId]
    );
    res.json(rows.map(serializeCampaignUpdate));
  } catch (err) {
    res.status(500).json({ message: "Failed to load campaign updates", error: err.message });
  }
});

router.post("/campaigns/:id/updates", verifyToken, verifyRole("Creator"), async (req, res) => {
  try {
    const campaignId = parseId(req.params.id);
    if (!campaignId) return res.status(404).json({ message: "Campaign not found" });

    const { title, body } = req.body;
    if (!title?.trim() || !body?.trim()) {
      return res.status(400).json({ message: "Title and body are required" });
    }

    const camps = await query(
      `SELECT c.id, u.id AS creator_id
       FROM campaigns c
       INNER JOIN users u ON u.id = c.creator_id
       WHERE c.id = ? AND u.email = ?
       LIMIT 1`,
      [campaignId, req.decoded.email]
    );
    if (!camps[0]) return res.status(404).json({ message: "Campaign not found" });

    const insertRes = await query(
      `INSERT INTO campaign_updates (campaign_id, author_id, title, body)
       VALUES (?, ?, ?, ?)`,
      [campaignId, camps[0].creator_id, title.trim(), body.trim()]
    );

    const rows = await query(
      `SELECT cu.*, u.email AS author_email
       FROM campaign_updates cu
       INNER JOIN users u ON u.id = cu.author_id
       WHERE cu.id = ? LIMIT 1`,
      [insertRes.insertId]
    );
    const update = serializeCampaignUpdate(rows[0]);
    emit(req, "campaign:update", { campaignId: String(campaignId), update });
    res.status(201).json(update);
  } catch (err) {
    res.status(500).json({ message: "Could not post update", error: err.message });
  }
});

// Campaign comments & reactions
router.get("/campaigns/:id/comments", async (req, res) => {
  try {
    const campaignId = parseId(req.params.id);
    if (!campaignId) return res.json([]);

    const rows = await query(
      `SELECT cc.*, u.email AS author_email, u.name AS author_name
       FROM campaign_comments cc
       INNER JOIN users u ON u.id = cc.author_id
       WHERE cc.campaign_id = ?
       ORDER BY cc.created_at DESC`,
      [campaignId]
    );
    const reactionMap = await loadReactionsForComments(rows.map((r) => r.id));
    res.json(rows.map((r) => serializeCampaignComment(r, reactionMap.get(r.id) || [])));
  } catch (err) {
    res.status(500).json({ message: "Failed to load comments", error: err.message });
  }
});

router.post("/campaigns/:id/comments", verifyToken, async (req, res) => {
  try {
    const campaignId = parseId(req.params.id);
    if (!campaignId) return res.status(404).json({ message: "Campaign not found" });

    const body = String(req.body.body || "").trim();
    if (!body) return res.status(400).json({ message: "Comment body is required" });

    const user = await findUserByEmail(req.decoded.email);
    if (!user) return res.status(404).json({ message: "User not found" });

    const campRows = await query("SELECT id FROM campaigns WHERE id = ? LIMIT 1", [campaignId]);
    if (!campRows[0]) return res.status(404).json({ message: "Campaign not found" });

    const insertRes = await query(
      "INSERT INTO campaign_comments (campaign_id, author_id, body) VALUES (?, ?, ?)",
      [campaignId, user.id, body]
    );

    const rows = await query(
      `SELECT cc.*, u.email AS author_email, u.name AS author_name
       FROM campaign_comments cc
       INNER JOIN users u ON u.id = cc.author_id
       WHERE cc.id = ? LIMIT 1`,
      [insertRes.insertId]
    );
    const comment = serializeCampaignComment(rows[0], []);
    emit(req, "campaign:comment", { campaignId: String(campaignId), comment });
    res.status(201).json(comment);
  } catch (err) {
    res.status(500).json({ message: "Could not post comment", error: err.message });
  }
});

router.post("/comments/:id/react", verifyToken, async (req, res) => {
  try {
    const commentId = parseId(req.params.id);
    if (!commentId) return res.status(404).json({ message: "Comment not found" });

    const type = req.body.type === "helpful" ? "helpful" : "like";
    const user = await findUserByEmail(req.decoded.email);
    if (!user) return res.status(404).json({ message: "User not found" });

    const comment = await withTransaction(async (conn) => {
      const existing = await query(
        "SELECT id FROM campaign_comments WHERE id = ? LIMIT 1 FOR UPDATE",
        [commentId],
        conn
      );
      if (!existing[0]) return null;

      await query(
        `INSERT INTO comment_reactions (comment_id, user_id, reaction_type)
         VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE reaction_type = VALUES(reaction_type)`,
        [commentId, user.id, type],
        conn
      );

      const rows = await query(
        `SELECT cc.*, u.email AS author_email, u.name AS author_name
         FROM campaign_comments cc
         INNER JOIN users u ON u.id = cc.author_id
         WHERE cc.id = ? LIMIT 1`,
        [commentId],
        conn
      );
      const reactionMap = await loadReactionsForComments([commentId], conn);
      return serializeCampaignComment(rows[0], reactionMap.get(commentId) || []);
    });

    if (!comment) return res.status(404).json({ message: "Comment not found" });
    res.json(comment);
  } catch (err) {
    res.status(500).json({ message: "Could not react to comment", error: err.message });
  }
});

// Bookmarks
router.get("/bookmarks", verifyToken, async (req, res) => {
  try {
    const user = await findUserByEmail(req.decoded.email);
    if (!user) return res.json([]);

    const rows = await query(
      `SELECT
         b.id AS bookmark_id,
         b.created_at AS bookmark_created_at,
         b.updated_at AS bookmark_updated_at,
         c.*,
         cc.name AS category_name,
         cu.name AS creator_name,
         cu.email AS creator_email
       FROM bookmarks b
       INNER JOIN campaigns c ON c.id = b.campaign_id
       INNER JOIN campaign_categories cc ON cc.id = c.category_id
       INNER JOIN users cu ON cu.id = c.creator_id
       WHERE b.user_id = ?
       ORDER BY b.created_at DESC`,
      [user.id]
    );

    res.json(
      rows.map((r) => ({
        _id: r.bookmark_id,
        id: r.bookmark_id,
        email: user.email,
        campaign: serializeCampaign(r),
        createdAt: r.bookmark_created_at,
        updatedAt: r.bookmark_updated_at,
      }))
    );
  } catch (err) {
    res.status(500).json({ message: "Failed to load bookmarks", error: err.message });
  }
});

router.post("/bookmarks/:campaignId", verifyToken, async (req, res) => {
  try {
    const campaignId = parseId(req.params.campaignId);
    if (!campaignId) return res.status(404).json({ message: "Campaign not found" });

    const user = await findUserByEmail(req.decoded.email);
    if (!user) return res.status(404).json({ message: "User not found" });

    const campRows = await query("SELECT id FROM campaigns WHERE id = ? LIMIT 1", [campaignId]);
    if (!campRows[0]) return res.status(404).json({ message: "Campaign not found" });

    await query(
      `INSERT INTO bookmarks (user_id, campaign_id)
       VALUES (?, ?)
       ON DUPLICATE KEY UPDATE updated_at = CURRENT_TIMESTAMP`,
      [user.id, campaignId]
    );

    const rows = await query(
      "SELECT * FROM bookmarks WHERE user_id = ? AND campaign_id = ? LIMIT 1",
      [user.id, campaignId]
    );
    const b = rows[0];
    res.status(201).json({
      _id: b.id,
      id: b.id,
      email: user.email,
      campaign: b.campaign_id,
      createdAt: b.created_at,
      updatedAt: b.updated_at,
    });
  } catch (err) {
    res.status(500).json({ message: "Could not save bookmark", error: err.message });
  }
});

router.delete("/bookmarks/:campaignId", verifyToken, async (req, res) => {
  try {
    const campaignId = parseId(req.params.campaignId);
    const user = await findUserByEmail(req.decoded.email);
    if (campaignId && user) {
      await query("DELETE FROM bookmarks WHERE user_id = ? AND campaign_id = ?", [user.id, campaignId]);
    }
    res.status(204).end();
  } catch (err) {
    res.status(500).json({ message: "Could not remove bookmark", error: err.message });
  }
});

// Public creator profile + verification badge
router.get("/creators/:email", async (req, res) => {
  try {
    const creatorRows = await query(
      "SELECT id, name, email, photo_url, role, created_at FROM users WHERE email = ? LIMIT 1",
      [String(req.params.email || "").toLowerCase()]
    );
    const userRow = creatorRows[0];
    if (!userRow || userRow.role !== "Creator") {
      return res.status(404).json({ message: "Creator not found" });
    }

    const [campaignRows, verificationRows] = await Promise.all([
      query(
        `${CAMPAIGN_SELECT_SQL}
         WHERE c.creator_id = ? AND c.status = 'approved'
         ORDER BY c.created_at DESC`,
        [userRow.id]
      ),
      query(
        "SELECT status FROM creator_verifications WHERE user_id = ? LIMIT 1",
        [userRow.id]
      ),
    ]);

    const campaigns = campaignRows.map(serializeCampaign);
    const successRate = campaigns.length
      ? Math.round((campaigns.filter((c) => c.amount_raised >= c.funding_goal).length / campaigns.length) * 100)
      : 0;

    res.json({
      user: {
        _id: userRow.id,
        id: userRow.id,
        name: userRow.name,
        photoURL: userRow.photo_url || "",
        createdAt: userRow.created_at,
        role: userRow.role,
      },
      campaigns,
      verified: verificationRows[0]?.status === "verified",
      successRate,
    });
  } catch (err) {
    res.status(500).json({ message: "Failed to load creator profile", error: err.message });
  }
});

// Creator KYC verification submission
router.post("/verification", verifyToken, verifyRole("Creator"), async (req, res) => {
  try {
    const { documentType, documentReference } = req.body;
    const validTypes = ["national_id", "passport", "business_registration"];
    if (!validTypes.includes(documentType) || !String(documentReference || "").trim()) {
      return res.status(400).json({ message: "Valid documentType and documentReference are required" });
    }

    const user = await findUserByEmail(req.decoded.email);
    if (!user) return res.status(404).json({ message: "User not found" });

    await query(
      `INSERT INTO creator_verifications (user_id, document_type, document_reference, status, reviewed_by_id, reviewed_at)
       VALUES (?, ?, ?, 'pending', NULL, NULL)
       ON DUPLICATE KEY UPDATE
         document_type = VALUES(document_type),
         document_reference = VALUES(document_reference),
         status = 'pending',
         reviewed_by_id = NULL,
         reviewed_at = NULL`,
      [user.id, documentType, String(documentReference).trim()]
    );

    const rows = await query(
      `SELECT cv.*, u.email, rv.email AS reviewer_email
       FROM creator_verifications cv
       INNER JOIN users u ON u.id = cv.user_id
       LEFT JOIN users rv ON rv.id = cv.reviewed_by_id
       WHERE cv.user_id = ? LIMIT 1`,
      [user.id]
    );
    res.status(201).json(serializeCreatorVerification(rows[0]));
  } catch (err) {
    res.status(500).json({ message: "Could not submit verification", error: err.message });
  }
});

// Support tickets and replies
router.get("/tickets", verifyToken, async (req, res) => {
  try {
    let rows;
    if (req.decoded.role === "Admin") {
      rows = await query(
        `SELECT st.*, u.email
         FROM support_tickets st
         INNER JOIN users u ON u.id = st.user_id
         ORDER BY st.updated_at DESC`
      );
    } else {
      rows = await query(
        `SELECT st.*, u.email
         FROM support_tickets st
         INNER JOIN users u ON u.id = st.user_id
         WHERE u.email = ?
         ORDER BY st.updated_at DESC`,
        [req.decoded.email]
      );
    }

    const repliesMap = await loadRepliesForTickets(rows.map((r) => r.id));
    res.json(rows.map((r) => serializeSupportTicket(r, repliesMap.get(r.id) || [])));
  } catch (err) {
    res.status(500).json({ message: "Failed to load support tickets", error: err.message });
  }
});

router.post("/tickets", verifyToken, async (req, res) => {
  try {
    const { subject, message } = req.body;
    if (!String(subject || "").trim() || !String(message || "").trim()) {
      return res.status(400).json({ message: "Subject and message are required" });
    }

    const user = await findUserByEmail(req.decoded.email);
    if (!user) return res.status(404).json({ message: "User not found" });

    const insertRes = await query(
      `INSERT INTO support_tickets (user_id, subject, message, status)
       VALUES (?, ?, ?, 'open')`,
      [user.id, String(subject).trim(), String(message).trim()]
    );

    const rows = await query(
      `SELECT st.*, u.email
       FROM support_tickets st
       INNER JOIN users u ON u.id = st.user_id
       WHERE st.id = ? LIMIT 1`,
      [insertRes.insertId]
    );
    res.status(201).json(serializeSupportTicket(rows[0], []));
  } catch (err) {
    res.status(500).json({ message: "Could not create support ticket", error: err.message });
  }
});

router.post("/tickets/:id/replies", verifyToken, async (req, res) => {
  try {
    const ticketId = parseId(req.params.id);
    if (!ticketId) return res.status(404).json({ message: "Ticket not found" });

    const message = String(req.body.message || "").trim();
    if (!message) return res.status(400).json({ message: "Reply message is required" });

    const user = await findUserByEmail(req.decoded.email);
    if (!user) return res.status(404).json({ message: "User not found" });

    const ticket = await withTransaction(async (conn) => {
      const ticketRows = await query(
        `SELECT st.*, u.email
         FROM support_tickets st
         INNER JOIN users u ON u.id = st.user_id
         WHERE st.id = ? LIMIT 1 FOR UPDATE`,
        [ticketId],
        conn
      );
      const t = ticketRows[0];
      if (!t) return { errorStatus: 404, errorMessage: "Ticket not found" };
      if (req.decoded.role !== "Admin" && t.user_id !== user.id) {
        return { errorStatus: 403, errorMessage: "Forbidden" };
      }

      await query(
        "INSERT INTO support_ticket_replies (ticket_id, author_id, message) VALUES (?, ?, ?)",
        [ticketId, user.id, message],
        conn
      );
      if (req.decoded.role === "Admin" && t.status === "open") {
        await query("UPDATE support_tickets SET status = 'in_progress' WHERE id = ?", [ticketId], conn);
      }

      const updatedRows = await query(
        `SELECT st.*, u.email
         FROM support_tickets st
         INNER JOIN users u ON u.id = st.user_id
         WHERE st.id = ? LIMIT 1`,
        [ticketId],
        conn
      );
      const repliesMap = await loadRepliesForTickets([ticketId], conn);
      return { ticket: serializeSupportTicket(updatedRows[0], repliesMap.get(ticketId) || []) };
    });

    if (ticket.errorStatus) {
      return res.status(ticket.errorStatus).json({ message: ticket.errorMessage });
    }
    res.status(201).json(ticket.ticket);
  } catch (err) {
    res.status(500).json({ message: "Could not add reply", error: err.message });
  }
});

export default router;
