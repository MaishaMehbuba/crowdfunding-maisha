import { query } from "../config/db.js";
import { parseId } from "./dbHelpers.js";

export const logAudit = async (req, action, target = "", details = "", conn = null) => {
  try {
    const actorUserId = parseId(req.decoded?.id);
    await query(
      `INSERT INTO audit_logs (actor_user_id, actor_email, actor_role, action, target, details, logged_at)
       VALUES (?, ?, ?, ?, ?, ?, NOW())`,
      [
        actorUserId,
        req.decoded?.email || "system",
        req.decoded?.role || "system",
        action,
        String(target || ""),
        String(details || ""),
      ],
      conn
    );
  } catch (err) {
    console.error("Audit log failed:", err.message);
  }
};
