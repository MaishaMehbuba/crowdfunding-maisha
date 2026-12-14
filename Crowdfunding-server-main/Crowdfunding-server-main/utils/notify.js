import { query } from "../config/db.js";
import { serializeNotification } from "./serializers.js";

let emitNotification = null;
export const setNotificationEmitter = (emitter) => { emitNotification = emitter; };

export const notify = async (message, toEmail, actionRoute, conn = null) => {
  try {
    const users = await query(
      "SELECT id, email FROM users WHERE email = ? LIMIT 1",
      [String(toEmail || "").toLowerCase()],
      conn
    );
    if (!users[0]) return null;

    const result = await query(
      `INSERT INTO notifications (user_id, message, action_route, is_read, created_at)
       VALUES (?, ?, ?, FALSE, NOW())`,
      [users[0].id, message, actionRoute],
      conn
    );

    const rows = await query(
      `SELECT n.*, u.email AS to_email
       FROM notifications n
       INNER JOIN users u ON u.id = n.user_id
       WHERE n.id = ? LIMIT 1`,
      [result.insertId],
      conn
    );

    const notification = serializeNotification(rows[0]);
    if (notification) emitNotification?.(notification);
    return notification;
  } catch (err) {
    console.error("Failed to create notification:", err.message);
    return null;
  }
};
