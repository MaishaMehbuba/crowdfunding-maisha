-- ============================================================================
-- Founded Crowdfunding Platform — MySQL 8+ Relational Schema (20 Tables)
-- Storage Engine: InnoDB | Charset: utf8mb4
-- Compatible with MySQL Workbench and mysql CLI
-- ============================================================================

CREATE DATABASE IF NOT EXISTS crowdfunding
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE crowdfunding;

-- ----------------------------------------------------------------------------
-- 1. users
-- Core platform accounts (Supporter, Creator, Admin)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(255) NOT NULL,
  photo_url VARCHAR(500) NOT NULL DEFAULT '',
  password_hash VARCHAR(255) NULL,
  role ENUM('Supporter', 'Creator', 'Admin') NOT NULL DEFAULT 'Supporter',
  credits DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  provider ENUM('password', 'google') NOT NULL DEFAULT 'password',
  is_verified BOOLEAN NOT NULL DEFAULT FALSE,
  refresh_token_version INT NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_users_email (email),
  INDEX idx_users_role (role),
  INDEX idx_users_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 2. user_security_tokens
-- Normalized email verification & password reset tokens (SHA-256 hashed)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS user_security_tokens (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  token_type ENUM('email_verification', 'password_reset') NOT NULL,
  token_hash CHAR(64) NOT NULL,
  expires_at DATETIME NOT NULL,
  used_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_user_token_type (user_id, token_type),
  UNIQUE KEY uq_security_token_hash (token_hash),
  INDEX idx_security_tokens_expires (expires_at),
  CONSTRAINT fk_security_tokens_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 3. user_referrals
-- Normalized referral codes and referrer relationships
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS user_referrals (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  referral_code VARCHAR(32) NOT NULL,
  referred_by_user_id INT NULL,
  referrer_bonus_credits DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  referee_bonus_credits DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_user_referrals_user (user_id),
  UNIQUE KEY uq_user_referrals_code (referral_code),
  INDEX idx_user_referrals_referrer (referred_by_user_id),
  CONSTRAINT fk_referrals_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_referrals_referrer
    FOREIGN KEY (referred_by_user_id) REFERENCES users(id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 4. creator_subscriptions
-- Normalized SaaS plan & Stripe subscription metadata for Creators
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS creator_subscriptions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  plan ENUM('Free', 'Pro') NOT NULL DEFAULT 'Free',
  stripe_customer_id VARCHAR(100) NULL,
  stripe_subscription_id VARCHAR(100) NULL,
  status ENUM('inactive', 'active', 'trialing', 'past_due', 'canceled') NOT NULL DEFAULT 'inactive',
  plan_renews_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_creator_sub_user (user_id),
  UNIQUE KEY uq_creator_sub_stripe_customer (stripe_customer_id),
  UNIQUE KEY uq_creator_sub_stripe_subscription (stripe_subscription_id),
  INDEX idx_creator_sub_plan (plan),
  CONSTRAINT fk_creator_subscriptions_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 5. campaign_categories
-- Lookup table for campaign categories
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS campaign_categories (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(80) NOT NULL,
  slug VARCHAR(80) NOT NULL,
  description VARCHAR(255) NOT NULL DEFAULT '',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_campaign_categories_name (name),
  UNIQUE KEY uq_campaign_categories_slug (slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 6. campaigns
-- Crowdfunding campaigns created by Creators
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS campaigns (
  id INT AUTO_INCREMENT PRIMARY KEY,
  creator_id INT NOT NULL,
  category_id INT NOT NULL,
  campaign_title VARCHAR(255) NOT NULL,
  campaign_story TEXT NOT NULL,
  funding_goal DECIMAL(12, 2) NOT NULL,
  minimum_contribution DECIMAL(12, 2) NOT NULL,
  deadline DATETIME NOT NULL,
  reward_info TEXT NOT NULL,
  campaign_image_url VARCHAR(500) NOT NULL,
  amount_raised DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  status ENUM('pending', 'approved', 'rejected', 'suspended') NOT NULL DEFAULT 'pending',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_campaigns_status_deadline (status, deadline),
  INDEX idx_campaigns_creator (creator_id),
  INDEX idx_campaigns_category (category_id),
  INDEX idx_campaigns_amount_raised (amount_raised),
  FULLTEXT INDEX ft_campaigns_title (campaign_title),
  CONSTRAINT fk_campaigns_creator
    FOREIGN KEY (creator_id) REFERENCES users(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_campaigns_category
    FOREIGN KEY (category_id) REFERENCES campaign_categories(id)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 7. contributions
-- Supporter credit pledges toward campaigns
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS contributions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  campaign_id INT NOT NULL,
  supporter_id INT NOT NULL,
  contribution_amount DECIMAL(12, 2) NOT NULL,
  status ENUM('pending', 'approved', 'rejected') NOT NULL DEFAULT 'pending',
  contributed_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_contributions_supporter_status (supporter_id, status),
  INDEX idx_contributions_campaign_status (campaign_id, status),
  INDEX idx_contributions_date (contributed_at),
  CONSTRAINT fk_contributions_campaign
    FOREIGN KEY (campaign_id) REFERENCES campaigns(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_contributions_supporter
    FOREIGN KEY (supporter_id) REFERENCES users(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 8. payments
-- Credit purchase payments (Stripe or dummy test purchases)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS payments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  credits DECIMAL(12, 2) NOT NULL,
  amount DECIMAL(12, 2) NOT NULL,
  transaction_id VARCHAR(255) NOT NULL,
  paid_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_payments_transaction_id (transaction_id),
  INDEX idx_payments_user_date (user_id, paid_at),
  CONSTRAINT fk_payments_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 9. withdrawals
-- Creator payout requests and platform fee accounting
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS withdrawals (
  id INT AUTO_INCREMENT PRIMARY KEY,
  creator_id INT NOT NULL,
  withdrawal_credit DECIMAL(12, 2) NOT NULL,
  withdrawal_amount DECIMAL(12, 2) NOT NULL,
  gross_amount DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  platform_fee DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  plan_at_withdrawal ENUM('Free', 'Pro') NOT NULL DEFAULT 'Free',
  payment_system VARCHAR(50) NOT NULL,
  account_number VARCHAR(120) NOT NULL,
  status ENUM('pending', 'approved') NOT NULL DEFAULT 'pending',
  withdraw_date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  approved_at DATETIME NULL,
  INDEX idx_withdrawals_creator_date (creator_id, withdraw_date),
  INDEX idx_withdrawals_status_date (status, withdraw_date),
  CONSTRAINT fk_withdrawals_creator
    FOREIGN KEY (creator_id) REFERENCES users(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 10. notifications
-- In-app notifications delivered via REST and Socket.IO
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS notifications (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  message TEXT NOT NULL,
  action_route VARCHAR(255) NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_notifications_user_time (user_id, created_at),
  CONSTRAINT fk_notifications_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 11. bookmarks
-- Saved campaigns (many-to-many junction between users and campaigns)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS bookmarks (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  campaign_id INT NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_bookmarks_user_campaign (user_id, campaign_id),
  INDEX idx_bookmarks_campaign (campaign_id),
  CONSTRAINT fk_bookmarks_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_bookmarks_campaign
    FOREIGN KEY (campaign_id) REFERENCES campaigns(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 12. campaign_comments
-- Supporter/user discussion comments on campaigns
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS campaign_comments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  campaign_id INT NOT NULL,
  author_id INT NOT NULL,
  body TEXT NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_comments_campaign_created (campaign_id, created_at),
  INDEX idx_comments_author (author_id),
  CONSTRAINT fk_comments_campaign
    FOREIGN KEY (campaign_id) REFERENCES campaigns(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_comments_author
    FOREIGN KEY (author_id) REFERENCES users(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 13. comment_reactions
-- Normalized reactions (like/helpful) on campaign comments
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS comment_reactions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  comment_id INT NOT NULL,
  user_id INT NOT NULL,
  reaction_type ENUM('like', 'helpful') NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_comment_reactions_comment_user (comment_id, user_id),
  INDEX idx_comment_reactions_user (user_id),
  CONSTRAINT fk_comment_reactions_comment
    FOREIGN KEY (comment_id) REFERENCES campaign_comments(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_comment_reactions_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 14. campaign_updates
-- Creator progress updates posted to campaigns
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS campaign_updates (
  id INT AUTO_INCREMENT PRIMARY KEY,
  campaign_id INT NOT NULL,
  author_id INT NOT NULL,
  title VARCHAR(120) NOT NULL,
  body TEXT NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_updates_campaign_created (campaign_id, created_at),
  INDEX idx_updates_author (author_id),
  CONSTRAINT fk_updates_campaign
    FOREIGN KEY (campaign_id) REFERENCES campaigns(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_updates_author
    FOREIGN KEY (author_id) REFERENCES users(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 15. creator_verifications
-- KYC / identity verification submissions by Creators
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS creator_verifications (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  document_type ENUM('national_id', 'passport', 'business_registration') NOT NULL,
  document_reference VARCHAR(300) NOT NULL,
  status ENUM('pending', 'verified', 'rejected') NOT NULL DEFAULT 'pending',
  reviewed_by_id INT NULL,
  reviewed_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_creator_verifications_user (user_id),
  INDEX idx_creator_verifications_status (status),
  CONSTRAINT fk_verifications_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_verifications_reviewer
    FOREIGN KEY (reviewed_by_id) REFERENCES users(id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 16. reports
-- Suspicious/fraudulent campaign reports filed by Supporters
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS reports (
  id INT AUTO_INCREMENT PRIMARY KEY,
  campaign_id INT NOT NULL,
  reporter_id INT NOT NULL,
  reason TEXT NOT NULL,
  reported_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_reports_campaign (campaign_id),
  INDEX idx_reports_reporter (reporter_id),
  INDEX idx_reports_date (reported_at),
  CONSTRAINT fk_reports_campaign
    FOREIGN KEY (campaign_id) REFERENCES campaigns(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_reports_reporter
    FOREIGN KEY (reporter_id) REFERENCES users(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 17. support_tickets
-- User support tickets
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS support_tickets (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  subject VARCHAR(160) NOT NULL,
  message TEXT NOT NULL,
  status ENUM('open', 'in_progress', 'closed') NOT NULL DEFAULT 'open',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_tickets_user (user_id),
  INDEX idx_tickets_status_updated (status, updated_at),
  CONSTRAINT fk_tickets_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 18. support_ticket_replies
-- Normalized replies on support tickets
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS support_ticket_replies (
  id INT AUTO_INCREMENT PRIMARY KEY,
  ticket_id INT NOT NULL,
  author_id INT NOT NULL,
  message TEXT NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_ticket_replies_ticket (ticket_id, created_at),
  INDEX idx_ticket_replies_author (author_id),
  CONSTRAINT fk_ticket_replies_ticket
    FOREIGN KEY (ticket_id) REFERENCES support_tickets(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_ticket_replies_author
    FOREIGN KEY (author_id) REFERENCES users(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 19. contacts
-- Public contact form submissions
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS contacts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  submitted_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_contacts_email (email),
  INDEX idx_contacts_submitted_at (submitted_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 20. audit_logs
-- Immutable administrative audit trail
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS audit_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  actor_user_id INT NULL,
  actor_email VARCHAR(255) NOT NULL,
  actor_role VARCHAR(40) NOT NULL,
  action VARCHAR(80) NOT NULL,
  target VARCHAR(255) NOT NULL DEFAULT '',
  details TEXT NOT NULL,
  logged_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_audit_logs_time (logged_at),
  INDEX idx_audit_logs_action (action),
  INDEX idx_audit_logs_actor (actor_user_id),
  CONSTRAINT fk_audit_logs_actor
    FOREIGN KEY (actor_user_id) REFERENCES users(id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
