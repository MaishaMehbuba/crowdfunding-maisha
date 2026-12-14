import express from "express";
import Stripe from "stripe";
import { query, withTransaction } from "../config/db.js";
import { findUserByEmail } from "../utils/dbHelpers.js";
import { verifyToken } from "../middleware/verifyToken.js";
import { verifyRole } from "../middleware/verifyRole.js";

const router = express.Router();
const stripe = process.env.STRIPE_SECRET_KEY ? new Stripe(process.env.STRIPE_SECRET_KEY) : null;
const CLIENT_URL = (process.env.CLIENT_URL || "http://localhost:5173").split(",")[0];

const PLANS = {
  Free: { label: "Free", fee: 0.10, priceId: null },
  Pro: { label: "Pro", fee: 0.05, priceId: process.env.STRIPE_PRO_PRICE_ID || null },
};

// Current plan + platform fee for the logged-in creator
router.get("/status", verifyToken, verifyRole("Creator"), async (req, res) => {
  try {
    const user = await findUserByEmail(req.decoded.email);
    if (!user) return res.status(404).json({ message: "User not found" });

    const plan = user.plan || "Free";
    res.json({
      plan,
      fee: PLANS[plan]?.fee ?? 0.1,
      renewsAt: user.plan_renews_at || null,
      stripeConfigured: !!stripe && !!PLANS.Pro.priceId,
    });
  } catch (err) {
    res.status(500).json({ message: "Failed to load billing status", error: err.message });
  }
});

// Starts a Stripe Checkout subscription session for the Pro plan
router.post("/create-subscription-session", verifyToken, verifyRole("Creator"), async (req, res) => {
  if (!stripe || !PLANS.Pro.priceId) {
    return res.status(503).json({
      message: "Subscription billing isn't configured on the server yet (STRIPE_PRO_PRICE_ID missing).",
    });
  }
  try {
    const user = await findUserByEmail(req.decoded.email);
    if (!user) return res.status(404).json({ message: "User not found" });

    let customerId = user.stripe_customer_id;
    if (!customerId) {
      const customer = await stripe.customers.create({ email: user.email, name: user.name });
      customerId = customer.id;
      await query(
        `INSERT INTO creator_subscriptions (user_id, plan, stripe_customer_id, status)
         VALUES (?, 'Free', ?, 'inactive')
         ON DUPLICATE KEY UPDATE stripe_customer_id = VALUES(stripe_customer_id)`,
        [user.id, customerId]
      );
    }

    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      customer: customerId,
      line_items: [{ price: PLANS.Pro.priceId, quantity: 1 }],
      success_url: `${CLIENT_URL}/dashboard/billing?upgraded=1`,
      cancel_url: `${CLIENT_URL}/dashboard/billing`,
      metadata: { email: user.email },
    });

    res.json({ url: session.url });
  } catch (err) {
    res.status(500).json({ message: "Could not start checkout", error: err.message });
  }
});

// Cancels the subscription at the end of the current billing period
router.post("/cancel", verifyToken, verifyRole("Creator"), async (req, res) => {
  if (!stripe) return res.status(503).json({ message: "Billing isn't configured on the server" });
  try {
    const user = await findUserByEmail(req.decoded.email);
    if (!user?.stripe_subscription_id) {
      return res.status(400).json({ message: "No active subscription found" });
    }
    await stripe.subscriptions.update(user.stripe_subscription_id, { cancel_at_period_end: true });
    res.json({ message: "Subscription will cancel at the end of the current billing period" });
  } catch (err) {
    res.status(500).json({ message: "Could not cancel subscription", error: err.message });
  }
});

// Stripe webhook handler — mounted separately in index.js with express.raw() BEFORE json parsing
export const stripeWebhookHandler = async (req, res) => {
  if (!stripe || !process.env.STRIPE_WEBHOOK_SECRET) return res.status(503).send("Webhook not configured");

  let event;
  try {
    event = stripe.webhooks.constructEvent(req.body, req.headers["stripe-signature"], process.env.STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    return res.status(400).send(`Webhook signature verification failed: ${err.message}`);
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object;
        const email = session.metadata?.email?.toLowerCase();
        if (email && session.subscription) {
          await withTransaction(async (conn) => {
            const users = await query("SELECT id FROM users WHERE email = ? LIMIT 1", [email], conn);
            if (!users[0]) return;
            await query(
              `INSERT INTO creator_subscriptions (user_id, plan, stripe_customer_id, stripe_subscription_id, status)
               VALUES (?, 'Pro', ?, ?, 'active')
               ON DUPLICATE KEY UPDATE
                 plan = 'Pro',
                 stripe_customer_id = COALESCE(VALUES(stripe_customer_id), stripe_customer_id),
                 stripe_subscription_id = VALUES(stripe_subscription_id),
                 status = 'active'`,
              [users[0].id, session.customer || null, session.subscription],
              conn
            );
          });
        }
        break;
      }
      case "customer.subscription.updated": {
        const sub = event.data.object;
        const status = sub.status;
        const plan = ["active", "trialing"].includes(status) ? "Pro" : "Free";
        const mappedStatus = ["active", "trialing", "past_due", "canceled"].includes(status) ? status : "inactive";
        const renewsAt = sub.current_period_end ? new Date(sub.current_period_end * 1000) : null;
        await query(
          `UPDATE creator_subscriptions
           SET plan = ?, status = ?, plan_renews_at = ?
           WHERE stripe_subscription_id = ?`,
          [plan, mappedStatus, renewsAt, sub.id]
        );
        break;
      }
      case "customer.subscription.deleted": {
        const sub = event.data.object;
        await query(
          `UPDATE creator_subscriptions
           SET plan = 'Free', stripe_subscription_id = NULL, status = 'canceled'
           WHERE stripe_subscription_id = ?`,
          [sub.id]
        );
        break;
      }
      default:
        break;
    }
    res.json({ received: true });
  } catch (err) {
    console.error("Webhook handling error:", err.message);
    res.status(500).send("Webhook handler error");
  }
};

export default router;
