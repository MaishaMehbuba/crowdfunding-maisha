import express from "express";
import { query } from "../config/db.js";
import { serializeNotification } from "../utils/serializers.js";
import { verifyToken } from "../middleware/verifyToken.js";

const router = express.Router();

router.get("/", verifyToken, async (req, res) => {
  try {
    const targetEmail = (req.query.email || req.decoded.email).toLowerCase();
    const rows = await query(
      `SELECT n.*, u.email AS to_email
       FROM notifications n
       INNER JOIN users u ON u.id = n.user_id
       WHERE u.email = ?
       ORDER BY n.created_at DESC
       LIMIT 30`,
      [targetEmail]
    );
    res.json(rows.map(serializeNotification));
  } catch (err) {
    res.status(500).json({ message: "Failed to load notifications", error: err.message });
  }
});

export default router;
