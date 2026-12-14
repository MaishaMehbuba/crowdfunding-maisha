# Entity Relationship Diagram — Founded Crowdfunding Platform (MySQL)

This document describes the normalized 20-table MySQL 8+ schema defined in [schema.sql](./schema.sql).

## Complete ER Diagram (All 20 Tables)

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

## Relationship Summary

### One-to-One (1:1) Relationships
- **`users` ↔ `user_referrals` (`user_id` UNIQUE FK)**: Each user has at most one referral profile storing their unique `referral_code` and optional `referred_by_user_id`.
- **`users` ↔ `creator_subscriptions` (`user_id` UNIQUE FK)**: Each Creator has at most one subscription record storing plan (`Free`/`Pro`), Stripe customer/subscription IDs, and renewal timestamp.
- **`users` ↔ `creator_verifications` (`user_id` UNIQUE FK)**: Each Creator submits at most one active verification record (`national_id`, `passport`, or `business_registration`).

### One-to-Many (1:N) Relationships
- **`users` → `user_security_tokens`**: A user can have up to one token per `token_type` (`email_verification`, `password_reset`).
- **`users` → `user_referrals` (`referred_by_user_id`)**: One user can refer many new users.
- **`users` → `campaigns` (`creator_id`)**: One Creator can launch many campaigns.
- **`campaign_categories` → `campaigns` (`category_id`)**: One category classifies many campaigns.
- **`campaigns` → `contributions` / `users` → `contributions`**: A campaign receives many pledges; a Supporter makes many pledges.
- **`users` → `payments`**: A Supporter can complete many credit top-up payments.
- **`users` → `withdrawals`**: A Creator can submit many withdrawal requests.
- **`users` → `notifications`**: A user receives many notifications.
- **`campaigns` → `campaign_updates` / `users` → `campaign_updates`**: Campaigns have multiple updates authored by their Creator.
- **`campaigns` → `campaign_comments` / `users` → `campaign_comments`**: Campaigns have many comments authored by users.
- **`campaigns` → `reports` / `users` → `reports`**: Campaigns can receive multiple reports submitted by Supporters.
- **`users` → `support_tickets` → `support_ticket_replies`**: Users open tickets; tickets accumulate replies from users or Admins.
- **`users` → `creator_verifications` (`reviewed_by_id`)**: An Admin can review many creator verifications.
- **`users` → `audit_logs` (`actor_user_id`)**: An Admin performs many audited actions (`ON DELETE SET NULL` preserves historical audit entries).

### Many-to-Many (M:N) Relationships (via Junction Tables)
- **`users` ↔ `campaigns` via `bookmarks`**: Enforces `UNIQUE (user_id, campaign_id)` so a user can save a campaign once.
- **`users` ↔ `campaign_comments` via `comment_reactions`**: Enforces `UNIQUE (comment_id, user_id)` so each user holds at most one reaction (`like` or `helpful`) per comment.

### Standalone Table
- **`contacts`**: Captures public visitor contact inquiries without requiring an account.
