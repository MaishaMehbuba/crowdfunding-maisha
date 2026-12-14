# Founded — Crowdfunding Platform Server (MySQL Edition)

## 1. Project Introduction

**Founded** is a full-stack crowdfunding platform built with React, Vite, Node.js, Express, Socket.IO, and **MySQL 8+**. Supporters purchase platform credits and pledge toward verified creator campaigns; Creators launch campaigns, post progress updates, and withdraw raised funds with plan-based platform fees; Admins review campaigns, moderate reports, approve payouts, inspect analytics, and audit platform actions.

This backend has been completely migrated from MongoDB/Mongoose to a normalized **20-table MySQL 8+ relational database** using `mysql2/promise`, connection pooling, parameterized SQL queries, and ACID database transactions.

---

## 2. Technology Stack

- **Runtime & Framework:** Node.js (>= 18), Express 4
- **Database:** MySQL 8+ (InnoDB, `utf8mb4_unicode_ci`) with `mysql2/promise`
- **Authentication & Security:** JWT access tokens (15 min) + rotating `httpOnly` refresh cookies (30 days), `bcryptjs`, Firebase ID token verification for Google Sign-In, `helmet`, `cors`, `express-rate-limit`, `compression`, `cookie-parser`
- **Real-time Events:** Socket.IO (`notification:new`, `campaign:update`, `campaign:comment`)
- **Payments & Subscriptions:** Stripe PaymentIntents, Stripe Checkout subscriptions, and raw-body Stripe Webhook signature verification (with local dummy-payment fallback when Stripe keys are unset)
- **Email & Media:** Nodemailer transactional email (falls back to console logging when SMTP is unconfigured), imgBB image uploads (client-side)
- **Frontend:** React 19, Vite 8, Tailwind CSS, Framer Motion, Recharts, React Router 7, Firebase Auth

---

## 3. System Architecture

```text
+-----------------------------------+        HTTP / REST + Cookies        +------------------------------------+
|  React + Vite Client (:5173)      | <---------------------------------> |  Express API Server (:5000)        |
|  - AuthContext (JWT + Firebase)   |        Socket.IO WebSocket          |  - Auth, Users, Campaigns, Admin   |
|  - Axios refresh-token interceptor| <---------------------------------> |  - Contributions, Payments, Billing|
|  - Stripe Elements & Recharts     |                                     |  - Engagement & Notifications      |
+-----------------------------------+                                     +-----------------+------------------+
                                                                                            |
                                                                                            | mysql2/promise Pool
                                                                                            | + ACID Transactions
                                                                                            v
                                                                          +------------------------------------+
                                                                          |  MySQL 8+ Database (crowdfunding)  |
                                                                          |  - 20 Normalized InnoDB Tables     |
                                                                          |  - Foreign Keys & Composite Indexes|
                                                                          +------------------------------------+
```

### Server Directory Layout

```text
config/
  db.js                 # MySQL connection pool, connectDB(), query(), withTransaction()
database/
  schema.sql            # Complete DDL for all 20 MySQL tables
  seed.sql              # Categories, demo accounts, and sample relational data
  ERD.md                # Standalone Mermaid ER Diagram and relationship reference
  migrations/
    README.md           # Incremental SQL migration workflow
middleware/
  verifyToken.js        # Bearer JWT verification
  verifyRole.js         # Role-based access control (Supporter, Creator, Admin)
routes/
  authRoutes.js         # Register, login, Google OAuth verification, refresh, logout, email/password tokens
  userRoutes.js         # Current user profile (/users/me)
  campaignRoutes.js     # Browse, search, create, update, approve/reject, delete & refund
  contributionRoutes.js # Supporter pledges, creator approval/rejection (transactional)
  paymentRoutes.js      # Stripe PaymentIntents, credit purchase confirmation, history
  withdrawalRoutes.js   # Creator payout requests and fee calculation
  billingRoutes.js      # Creator Pro subscription checkout, cancellation, raw-body Stripe webhook
  engagementRoutes.js   # Updates, comments, reactions, bookmarks, KYC verification, support tickets
  notificationRoutes.js # User notification feed
  reportRoutes.js       # Suspicious campaign reporting
  contactRoutes.js      # Public contact form
  adminRoutes.js        # Stats, SQL analytics aggregations, audit log, user/campaign/payout/report actions
utils/
  dbHelpers.js          # Parameterized SQL lookups and category resolution
  serializers.js        # Consistent JSON response mapping preserving frontend compatibility
  firebaseAuth.js       # RS256 Firebase ID token verification via Google public X.509 certs
  tokens.js             # Access/refresh JWT signing and SHA-256 token hashing
  notify.js             # Persistent notification insert + Socket.IO broadcast
  audit.js              # Audit log persistence
  email.js              # Nodemailer wrapper and HTML templates
seed.js                 # Node script to seed/reset demo accounts
seedCampaigns.js        # Node script to seed 8 approved demo campaigns
```

---

## 4. Database Architecture

- **Engine & Encoding:** Every table uses `ENGINE=InnoDB` with `utf8mb4` / `utf8mb4_unicode_ci`.
- **Primary Keys:** `INT AUTO_INCREMENT` surrogate primary keys across all 20 tables.
- **Monetary & Credit Precision:** `DECIMAL(12, 2)` for credits, funding goals, contributions, payments, gross payouts, platform fees, and net withdrawals.
- **Normalization (3NF):**
  - Verification and password reset tokens are extracted from users into `user_security_tokens`.
  - Referral codes and referrer links are extracted into `user_referrals`.
  - Creator SaaS plans and Stripe subscription IDs are extracted into `creator_subscriptions`.
  - Campaign categories are normalized into `campaign_categories` and linked via `campaigns.category_id`.
  - Embedded comment reactions are normalized into `comment_reactions`.
  - Embedded support ticket replies are normalized into `support_ticket_replies`.
- **Transactions:** Multi-step ledger mutations (registration + referral bonus, contribution pledge, contribution approval/rejection, campaign deletion refunds, credit purchase confirmation, withdrawal approval with campaign balance deduction, and Stripe subscription sync) execute inside `withTransaction(...)` with `FOR UPDATE` row locking where balances change.

---

## 5. Database Tables (Exactly 20 Normalized Tables)

| # | Table | Purpose |
|---|---|---|
| 1 | `users` | Core user accounts (`Supporter`, `Creator`, `Admin`), credentials, credit balance, and refresh token version |
| 2 | `user_security_tokens` | SHA-256 hashed email verification and password reset tokens with expiration and usage tracking |
| 3 | `user_referrals` | Unique referral codes per user, referrer foreign key, and referral bonus credit ledger |
| 4 | `creator_subscriptions` | Creator subscription tier (`Free` / `Pro`), Stripe customer/subscription IDs, status, and renewal date |
| 5 | `campaign_categories` | Normalized lookup table of campaign categories (`Technology`, `Art`, `Community`, etc.) |
| 6 | `campaigns` | Crowdfunding campaigns linked to `users` (creator) and `campaign_categories`, goals, deadlines, and raised credits |
| 7 | `contributions` | Supporter credit pledges linked to `campaigns` and `users`, with `pending`/`approved`/`rejected` lifecycle |
| 8 | `payments` | Credit top-up transactions linked to `users` with unique `transaction_id` idempotency guard |
| 9 | `withdrawals` | Creator payout requests storing gross USD, platform fee, net payout, plan snapshot, and approval status |
| 10 | `notifications` | Persistent user notifications (`to` user, message, target route, read status) pushed via Socket.IO |
| 11 | `bookmarks` | Many-to-many junction linking `users` and saved `campaigns` |
| 12 | `campaign_comments` | Discussion comments posted on `campaigns` by `users` |
| 13 | `comment_reactions` | Normalized `like` / `helpful` reactions on `campaign_comments` (one per user per comment) |
| 14 | `campaign_updates` | Creator progress updates published for a campaign |
| 15 | `creator_verifications` | Creator KYC document submissions and admin review metadata |
| 16 | `reports` | Suspicious/fraudulent campaign reports submitted by Supporters |
| 17 | `support_tickets` | User support requests and ticket workflow status (`open`, `in_progress`, `closed`) |
| 18 | `support_ticket_replies` | Threaded replies on `support_tickets` authored by users or Admins |
| 19 | `contacts` | Public contact form submissions from site visitors |
| 20 | `audit_logs` | Immutable admin action trail (role changes, deletions, payout approvals, campaign suspensions) |

---

## 6. Entity Relationship Diagram (All 20 Tables)

```mermaid
erDiagram
    users {
        INT id PK
        VARCHAR name
        VARCHAR email UK
        VARCHAR photo_url
        VARCHAR password_hash
        ENUM role
        DECIMAL credits
        ENUM provider
        BOOLEAN is_verified
        INT refresh_token_version
        DATETIME created_at
        DATETIME updated_at
    }

    user_security_tokens {
        INT id PK
        INT user_id FK
        ENUM token_type
        CHAR token_hash UK
        DATETIME expires_at
        DATETIME used_at
        DATETIME created_at
    }

    user_referrals {
        INT id PK
        INT user_id FK
        VARCHAR referral_code UK
        INT referred_by_user_id FK
        DECIMAL referrer_bonus_credits
        DECIMAL referee_bonus_credits
        DATETIME created_at
    }

    creator_subscriptions {
        INT id PK
        INT user_id FK
        ENUM plan
        VARCHAR stripe_customer_id UK
        VARCHAR stripe_subscription_id UK
        ENUM status
        DATETIME plan_renews_at
        DATETIME created_at
        DATETIME updated_at
    }

    campaign_categories {
        INT id PK
        VARCHAR name UK
        VARCHAR slug UK
        VARCHAR description
        DATETIME created_at
    }

    campaigns {
        INT id PK
        INT creator_id FK
        INT category_id FK
        VARCHAR campaign_title
        TEXT campaign_story
        DECIMAL funding_goal
        DECIMAL minimum_contribution
        DATETIME deadline
        TEXT reward_info
        VARCHAR campaign_image_url
        DECIMAL amount_raised
        ENUM status
        DATETIME created_at
        DATETIME updated_at
    }

    contributions {
        INT id PK
        INT campaign_id FK
        INT supporter_id FK
        DECIMAL contribution_amount
        ENUM status
        DATETIME contributed_at
        DATETIME updated_at
    }

    payments {
        INT id PK
        INT user_id FK
        DECIMAL credits
        DECIMAL amount
        VARCHAR transaction_id UK
        DATETIME paid_at
    }

    withdrawals {
        INT id PK
        INT creator_id FK
        DECIMAL withdrawal_credit
        DECIMAL withdrawal_amount
        DECIMAL gross_amount
        DECIMAL platform_fee
        ENUM plan_at_withdrawal
        VARCHAR payment_system
        VARCHAR account_number
        ENUM status
        DATETIME withdraw_date
        DATETIME approved_at
    }

    notifications {
        INT id PK
        INT user_id FK
        TEXT message
        VARCHAR action_route
        BOOLEAN is_read
        DATETIME created_at
    }

    bookmarks {
        INT id PK
        INT user_id FK
        INT campaign_id FK
        DATETIME created_at
        DATETIME updated_at
    }

    campaign_comments {
        INT id PK
        INT campaign_id FK
        INT author_id FK
        TEXT body
        DATETIME created_at
        DATETIME updated_at
    }

    comment_reactions {
        INT id PK
        INT comment_id FK
        INT user_id FK
        ENUM reaction_type
        DATETIME created_at
    }

    campaign_updates {
        INT id PK
        INT campaign_id FK
        INT author_id FK
        VARCHAR title
        TEXT body
        DATETIME created_at
        DATETIME updated_at
    }

    creator_verifications {
        INT id PK
        INT user_id FK
        ENUM document_type
        VARCHAR document_reference
        ENUM status
        INT reviewed_by_id FK
        DATETIME reviewed_at
        DATETIME created_at
        DATETIME updated_at
    }

    reports {
        INT id PK
        INT campaign_id FK
        INT reporter_id FK
        TEXT reason
        DATETIME reported_at
    }

    support_tickets {
        INT id PK
        INT user_id FK
        VARCHAR subject
        TEXT message
        ENUM status
        DATETIME created_at
        DATETIME updated_at
    }

    support_ticket_replies {
        INT id PK
        INT ticket_id FK
        INT author_id FK
        TEXT message
        DATETIME created_at
    }

    contacts {
        INT id PK
        VARCHAR name
        VARCHAR email
        TEXT message
        DATETIME submitted_at
    }

    audit_logs {
        INT id PK
        INT actor_user_id FK
        VARCHAR actor_email
        VARCHAR actor_role
        VARCHAR action
        VARCHAR target
        TEXT details
        DATETIME logged_at
    }

    users ||--o{ user_security_tokens : "owns security tokens"
    users ||--o| user_referrals : "has referral profile"
    users ||--o{ user_referrals : "refers users"
    users ||--o| creator_subscriptions : "holds creator plan"
    users ||--o{ campaigns : "creates"
    campaign_categories ||--o{ campaigns : "classifies"
    campaigns ||--o{ contributions : "receives"
    users ||--o{ contributions : "pledges"
    users ||--o{ payments : "purchases credits"
    users ||--o{ withdrawals : "requests payouts"
    users ||--o{ notifications : "receives"
    users ||--o{ bookmarks : "bookmarks"
    campaigns ||--o{ bookmarks : "bookmarked in"
    campaigns ||--o{ campaign_comments : "has comments"
    users ||--o{ campaign_comments : "writes comments"
    campaign_comments ||--o{ comment_reactions : "receives reactions"
    users ||--o{ comment_reactions : "reacts"
    campaigns ||--o{ campaign_updates : "has updates"
    users ||--o{ campaign_updates : "publishes updates"
    users ||--o| creator_verifications : "submits KYC"
    users ||--o{ creator_verifications : "reviews KYC"
    campaigns ||--o{ reports : "is reported"
    users ||--o{ reports : "submits reports"
    users ||--o{ support_tickets : "opens tickets"
    support_tickets ||--o{ support_ticket_replies : "has replies"
    users ||--o{ support_ticket_replies : "writes replies"
    users ||--o{ audit_logs : "performs audited actions"
```

See [database/ERD.md](./database/ERD.md) for the full cardinality breakdown.

---

## 7. Primary Key and Foreign Key Relationships

Every table uses `id INT AUTO_INCREMENT PRIMARY KEY`. Key foreign key rules:

- `user_security_tokens.user_id` → `users.id` (`ON DELETE CASCADE`)
- `user_referrals.user_id` → `users.id` (`ON DELETE CASCADE`), `referred_by_user_id` → `users.id` (`ON DELETE SET NULL`)
- `creator_subscriptions.user_id` → `users.id` (`ON DELETE CASCADE`)
- `campaigns.creator_id` → `users.id` (`ON DELETE CASCADE`), `category_id` → `campaign_categories.id` (`ON DELETE RESTRICT`)
- `contributions.campaign_id` → `campaigns.id` (`ON DELETE CASCADE`), `supporter_id` → `users.id` (`ON DELETE CASCADE`)
- `payments.user_id` → `users.id` (`ON DELETE CASCADE`)
- `withdrawals.creator_id` → `users.id` (`ON DELETE CASCADE`)
- `notifications.user_id` → `users.id` (`ON DELETE CASCADE`)
- `bookmarks.user_id` → `users.id` (`ON DELETE CASCADE`), `campaign_id` → `campaigns.id` (`ON DELETE CASCADE`)
- `campaign_comments.campaign_id` → `campaigns.id` (`ON DELETE CASCADE`), `author_id` → `users.id` (`ON DELETE CASCADE`)
- `comment_reactions.comment_id` → `campaign_comments.id` (`ON DELETE CASCADE`), `user_id` → `users.id` (`ON DELETE CASCADE`)
- `campaign_updates.campaign_id` → `campaigns.id` (`ON DELETE CASCADE`), `author_id` → `users.id` (`ON DELETE CASCADE`)
- `creator_verifications.user_id` → `users.id` (`ON DELETE CASCADE`), `reviewed_by_id` → `users.id` (`ON DELETE SET NULL`)
- `reports.campaign_id` → `campaigns.id` (`ON DELETE CASCADE`), `reporter_id` → `users.id` (`ON DELETE CASCADE`)
- `support_tickets.user_id` → `users.id` (`ON DELETE CASCADE`)
- `support_ticket_replies.ticket_id` → `support_tickets.id` (`ON DELETE CASCADE`), `author_id` → `users.id` (`ON DELETE CASCADE`)
- `audit_logs.actor_user_id` → `users.id` (`ON DELETE SET NULL` to preserve historical audit trails)

---

## 8. Database Setup Instructions (CLI)

1. Ensure MySQL 8+ is running on port `3306`.
2. Create the database and all 20 tables:
   ```bash
   mysql -u root -p < database/schema.sql
   ```
3. Load initial categories, demo accounts, and sample records:
   ```bash
   mysql -u root -p < database/seed.sql
   ```
   *(Or after installing Node dependencies, run `npm run seed` and `npm run seed:campaigns`.)*

---

## 9. MySQL Workbench Setup Instructions

1. Open **MySQL Workbench** and connect to your local MySQL 8+ instance (e.g., `127.0.0.1:3306`, user `root`).
2. Click **File → Open SQL Script...** and select `database/schema.sql`.
3. Click the **Execute (lightning bolt)** icon to create the `crowdfunding` schema and all 20 tables.
4. Refresh the **Schemas** pane and verify that `crowdfunding` lists 20 tables.
5. Open `database/seed.sql` and execute it to populate categories, demo users, and sample campaigns/records.
6. To inspect the relational diagram inside MySQL Workbench, choose **Database → Reverse Engineer...**, select `crowdfunding`, and generate the EER Diagram.

---

## 10. Environment Variable Configuration

Copy `.env.example` to `.env` inside `Crowdfunding-server-main/Crowdfunding-server-main/`:

```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173

DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=crowdfunding

JWT_SECRET=your_long_random_jwt_secret
JWT_REFRESH_SECRET=your_different_long_random_refresh_secret
FIREBASE_PROJECT_ID=croudfinding-3de70

STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=
STRIPE_PRO_PRICE_ID=

SMTP_HOST=
SMTP_PORT=587
SMTP_USER=
SMTP_PASS=
EMAIL_FROM="Founded" <no-reply@founded.app>
```

---

## 11. Backend Installation

```bash
cd Crowdfunding-server-main/Crowdfunding-server-main
npm install
```

Optional seed commands (once MySQL is running and `schema.sql` has been applied):

```bash
npm run seed
npm run seed:campaigns
```

---

## 12. Frontend Installation

```bash
cd Crowdfunding-client-main/Crowdfunding-client-main
npm install
```

Ensure `.env` in the client folder points to the backend API:

```env
VITE_API_URL=http://localhost:5000
```

---

## 13. How to Run the Complete Project Locally

1. Start MySQL 8+ and verify `crowdfunding` schema is initialized.
2. Start the backend server:
   ```bash
   cd Crowdfunding-server-main/Crowdfunding-server-main
   npm run dev
   ```
   Verify `GET http://localhost:5000/health` returns `{ "status": "ok", "database": "mysql", ... }`.
3. In a second terminal, start the frontend Vite dev server:
   ```bash
   cd Crowdfunding-client-main/Crowdfunding-client-main
   npm run dev
   ```
4. Open `http://localhost:5173` in your browser.

---

## 14. API Documentation & Endpoint Overview

| Base Route | Endpoints | Access |
|---|---|---|
| `/` & `/health` | `GET /`, `GET /health` | Public |
| `/auth` | `POST /register`, `POST /login`, `POST /google`, `POST /refresh`, `POST /logout`, `POST /resend-verification`, `GET /verify-email/:token`, `POST /forgot-password`, `POST /reset-password/:token` | Public (rate-limited) |
| `/users` | `GET /me`, `PATCH /me` | Authenticated |
| `/campaigns` | `GET /`, `GET /top`, `GET /:id`, `GET /mine`, `GET /stats`, `GET /pending`, `POST /`, `PATCH /:id`, `PATCH /:id/approve`, `PATCH /:id/reject`, `DELETE /:id` | Public / Role-guarded |
| `/contributions` | `GET /stats`, `GET /pending`, `GET /`, `POST /`, `PATCH /:id/approve`, `PATCH /:id/reject` | Supporter / Creator |
| `/payments` | `POST /create-payment-intent`, `POST /confirm`, `GET /` | Supporter |
| `/withdrawals` | `POST /`, `GET /` | Creator |
| `/billing` | `GET /status`, `POST /create-subscription-session`, `POST /cancel`, `POST /webhook` (raw body) | Creator / Stripe |
| `/engagement` | `GET/POST /campaigns/:id/updates`, `GET/POST /campaigns/:id/comments`, `POST /comments/:id/react`, `GET/POST/DELETE /bookmarks`, `GET /creators/:email`, `POST /verification`, `GET/POST /tickets`, `POST /tickets/:id/replies` | Public / Authenticated |
| `/notifications` | `GET /` | Authenticated |
| `/reports` | `POST /` | Supporter |
| `/contact` | `POST /` | Public |
| `/admin` | `GET /stats`, `GET /analytics`, `GET /audit-log`, `GET/DELETE /users`, `PATCH /users/:id/role`, `GET/DELETE /campaigns`, `GET /withdrawals/pending`, `PATCH /withdrawals/:id/approve`, `GET /reports`, `PATCH /reports/:id/suspend` | Admin |

---

## 15. Authentication Flow

1. **Password Registration & Login:** Passwords are hashed with `bcryptjs` (cost factor 10). Login issues a 15-minute JWT access token in the JSON body and a 30-day `httpOnly` refresh cookie (`founded_refresh` scoped to `/auth`).
2. **Token Rotation:** When the access token expires (401), the Axios interceptor calls `POST /auth/refresh`. The server verifies the refresh JWT and checks `refresh_token_version` in `users`. Logout and password reset increment `refresh_token_version`, revoking existing refresh cookies.
3. **Google Sign-In:** The client authenticates with Firebase Auth and sends the Firebase ID token (`idToken`) to `POST /auth/google`. The backend verifies the RS256 signature, issuer, and audience against Google's public Firebase X.509 certificates for `FIREBASE_PROJECT_ID`.
4. **Email Verification & Password Reset:** Random 32-byte tokens are generated; only their SHA-256 hashes and expiration timestamps are stored in `user_security_tokens`.

---

## 16. Payment Flow

1. **Credit Top-Up (`Supporter`):**
   - With Stripe configured: `POST /payments/create-payment-intent` creates a Stripe PaymentIntent with `email` and `credits` in metadata. After `stripe.confirmCardPayment(...)`, `POST /payments/confirm` re-verifies the PaymentIntent status, owner email, and credit count directly with Stripe before atomically inserting into `payments` and incrementing `users.credits` inside a MySQL transaction.
   - Without Stripe configured: The client sends `dummy_<timestamp>` to `POST /payments/confirm` for local testing.
2. **Creator Subscriptions (`Billing`):**
   - `POST /billing/create-subscription-session` creates a Stripe Checkout subscription session and stores `stripe_customer_id` in `creator_subscriptions`.
   - `POST /billing/webhook` (mounted before `express.json()` with `express.raw`) verifies `stripe-signature` and syncs `plan` (`Free` / `Pro`), `status`, and `plan_renews_at` in `creator_subscriptions`.
3. **Creator Withdrawals:**
   - Creators with at least 200 credits raised can request a withdrawal (`20 credits = $1` gross). Platform fee is 10% (`Free`) or 5% (`Pro`). Admin approval deducts credits across the creator's campaigns inside a locked MySQL transaction.

---

## 17. Demo Account Information

Verified from `seed.js`, `database/seed.sql`, and client `src/pages/Login.jsx`:

| Role | Email | Password | Starting Credits |
|---|---|---|---|
| Supporter | `demo.supporter@founded.app` | `Demo@1234` | 500 |
| Creator | `demo.creator@founded.app` | `Demo@1234` | 200 |
| Admin | `demo.admin@founded.app` | `Demo@1234` | 0 |

---

## 18. Troubleshooting Guide

- **`MySQL connection error: Access denied` or `ECONNREFUSED`:** Verify MySQL 8+ is running on `DB_HOST:DB_PORT` (`localhost:3306`) and `DB_USER` / `DB_PASSWORD` in `.env` match your MySQL credentials.
- **`Unknown database 'crowdfunding'`:** Run `database/schema.sql` in MySQL Workbench or `mysql -u root -p < database/schema.sql` before starting the server.
- **`Google sign-in failed` / `FIREBASE_PROJECT_ID` errors:** Ensure `FIREBASE_PROJECT_ID` in server `.env` matches `VITE_FIREBASE_PROJECT_ID` in client `.env`, and that the server can reach `https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com`.
- **Stripe buttons show unconfigured message:** Leave Stripe variables blank to use dummy credit purchases, or configure `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, and `STRIPE_PRO_PRICE_ID` for live Stripe test mode.
- **CORS errors on localhost:** Make sure `CLIENT_URL` in server `.env` matches your Vite dev URL (`http://localhost:5173`).
