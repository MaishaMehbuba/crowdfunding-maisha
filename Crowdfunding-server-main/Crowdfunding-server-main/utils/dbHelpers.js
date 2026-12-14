import { query } from "../config/db.js";
import { serializeUser, serializeCampaign } from "./serializers.js";

export const parseId = (raw) => {
  const num = Number(raw);
  return Number.isInteger(num) && num > 0 ? num : null;
};

export const USER_SELECT_SQL = `
  SELECT
    u.*,
    ur.referral_code,
    ref.email AS referred_by_email,
    cs.plan,
    cs.stripe_customer_id,
    cs.stripe_subscription_id,
    cs.status AS subscription_status,
    cs.plan_renews_at
  FROM users u
  LEFT JOIN user_referrals ur ON ur.user_id = u.id
  LEFT JOIN users ref ON ref.id = ur.referred_by_user_id
  LEFT JOIN creator_subscriptions cs ON cs.user_id = u.id
`;

export const findUserByEmail = async (email, conn = null) => {
  const rows = await query(
    `${USER_SELECT_SQL} WHERE u.email = ? LIMIT 1`,
    [String(email || "").toLowerCase()],
    conn
  );
  return rows[0] || null;
};

export const findUserById = async (id, conn = null) => {
  const parsed = parseId(id);
  if (!parsed) return null;
  const rows = await query(`${USER_SELECT_SQL} WHERE u.id = ? LIMIT 1`, [parsed], conn);
  return rows[0] || null;
};

export const getSerializedUserByEmail = async (email, conn = null) =>
  serializeUser(await findUserByEmail(email, conn));

export const getSerializedUserById = async (id, conn = null) =>
  serializeUser(await findUserById(id, conn));

export const CAMPAIGN_SELECT_SQL = `
  SELECT
    c.*,
    cc.name AS category_name,
    u.name AS creator_name,
    u.email AS creator_email
  FROM campaigns c
  INNER JOIN campaign_categories cc ON cc.id = c.category_id
  INNER JOIN users u ON u.id = c.creator_id
`;

export const findCampaignById = async (id, conn = null) => {
  const parsed = parseId(id);
  if (!parsed) return null;
  const rows = await query(`${CAMPAIGN_SELECT_SQL} WHERE c.id = ? LIMIT 1`, [parsed], conn);
  return serializeCampaign(rows[0] || null);
};

export const resolveCategoryId = async (categoryName, conn = null) => {
  const cleanName = String(categoryName || "").trim();
  if (!cleanName) return null;

  const existing = await query(
    "SELECT id FROM campaign_categories WHERE name = ? LIMIT 1",
    [cleanName],
    conn
  );
  if (existing[0]) return existing[0].id;

  const slug = cleanName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "") || "general";

  await query(
    "INSERT IGNORE INTO campaign_categories (name, slug, description) VALUES (?, ?, ?)",
    [cleanName, slug, `${cleanName} campaigns`],
    conn
  );
  const created = await query(
    "SELECT id FROM campaign_categories WHERE name = ? LIMIT 1",
    [cleanName],
    conn
  );
  return created[0]?.id || null;
};
