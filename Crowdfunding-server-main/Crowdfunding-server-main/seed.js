// Creates demo accounts referenced by the client's "Quick demo access" buttons.
// Run with: npm run seed  (after MySQL schema is created and .env DB_* variables are set)
import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import { connectDB, closeDB, query, withTransaction } from "./config/db.js";

dotenv.config();

const demoUsers = [
  { name: "Demo Supporter", email: "demo.supporter@founded.app", role: "Supporter", credits: 500, referralCode: "DEMOSUP01" },
  { name: "Demo Creator", email: "demo.creator@founded.app", role: "Creator", credits: 200, referralCode: "DEMOCRE01" },
  { name: "Demo Admin", email: "demo.admin@founded.app", role: "Admin", credits: 0, referralCode: "DEMOADM01" },
];
const DEMO_PASSWORD = "Demo@1234";

const run = async () => {
  await connectDB();
  const hashed = await bcrypt.hash(DEMO_PASSWORD, 10);

  await withTransaction(async (conn) => {
    for (const u of demoUsers) {
      const existing = await query("SELECT id FROM users WHERE email = ? LIMIT 1", [u.email], conn);
      let userId;

      if (existing[0]) {
        userId = existing[0].id;
        await query(
          `UPDATE users
           SET name = ?, role = ?, credits = ?, password_hash = ?, is_verified = TRUE
           WHERE id = ?`,
          [u.name, u.role, u.credits, hashed, userId],
          conn
        );
        console.log(`Updated: ${u.email}`);
      } else {
        const res = await query(
          `INSERT INTO users (name, email, photo_url, password_hash, role, credits, provider, is_verified)
           VALUES (?, ?, '', ?, ?, ?, 'password', TRUE)`,
          [u.name, u.email, hashed, u.role, u.credits],
          conn
        );
        userId = res.insertId;
        console.log(`Created: ${u.email}`);
      }

      await query(
        `INSERT INTO user_referrals (user_id, referral_code)
         VALUES (?, ?)
         ON DUPLICATE KEY UPDATE referral_code = COALESCE(referral_code, VALUES(referral_code))`,
        [userId, u.referralCode],
        conn
      );

      if (u.role === "Creator") {
        await query(
          `INSERT IGNORE INTO creator_subscriptions (user_id, plan, status)
           VALUES (?, 'Free', 'inactive')`,
          [userId],
          conn
        );
      }
    }
  });

  console.log("\nDemo accounts ready — password for all: " + DEMO_PASSWORD);
  await closeDB();
  process.exit(0);
};

run().catch(async (err) => {
  console.error(err);
  await closeDB().catch(() => {});
  process.exit(1);
});
