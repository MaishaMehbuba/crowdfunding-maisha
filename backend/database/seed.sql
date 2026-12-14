-- ============================================================================
-- Founded Crowdfunding Platform — Seed Data (MySQL 8+)
-- Populates all 20 normalized tables with consistent demo & sample records.
-- Note: Demo password for all seeded users is "Demo@1234" (bcrypt hash).
--       You can also run `npm run seed` and `npm run seed:campaigns` from Node.
-- ============================================================================

USE crowdfunding;

-- 1. campaign_categories (8 standard categories)
INSERT INTO campaign_categories (name, slug, description) VALUES
  ('Technology', 'technology', 'Open-source hardware, software, and civic tech'),
  ('Art', 'art', 'Public murals, installations, and visual arts'),
  ('Community', 'community', 'Neighborhood spaces, libraries, and mutual aid'),
  ('Health', 'health', 'Community clinics, wellness, and medical outreach'),
  ('Music', 'music', 'Independent recordings, youth orchestras, and concerts'),
  ('Education', 'education', 'Scholarships, classrooms, and learning tools'),
  ('Environment', 'environment', 'Conservation, restoration, and climate resilience'),
  ('Games', 'games', 'Indie games, tabletop projects, and interactive stories')
ON DUPLICATE KEY UPDATE description = VALUES(description);

-- 2. users (Demo Supporter, Demo Creator, Demo Admin — matching client quick demo buttons)
-- Password hash corresponds to "Demo@1234" (verified with bcryptjs)
INSERT INTO users (name, email, photo_url, password_hash, role, credits, provider, is_verified, refresh_token_version) VALUES
  ('Demo Supporter', 'demo.supporter@founded.app', '', '$2y$10$3NegnRNvMy7r4Q90mdgpfOPSL/9lZw9HYqtrz3koZWgvwwjUMfKYq', 'Supporter', 500.00, 'password', TRUE, 0),
  ('Demo Creator', 'demo.creator@founded.app', '', '$2y$10$3NegnRNvMy7r4Q90mdgpfOPSL/9lZw9HYqtrz3koZWgvwwjUMfKYq', 'Creator', 200.00, 'password', TRUE, 0),
  ('Demo Admin', 'demo.admin@founded.app', '', '$2y$10$3NegnRNvMy7r4Q90mdgpfOPSL/9lZw9HYqtrz3koZWgvwwjUMfKYq', 'Admin', 0.00, 'password', TRUE, 0),
  ('Ayesha Rahman', 'ayesha.supporter@founded.app', '', '$2y$10$3NegnRNvMy7r4Q90mdgpfOPSL/9lZw9HYqtrz3koZWgvwwjUMfKYq', 'Supporter', 180.00, 'password', TRUE, 0)
ON DUPLICATE KEY UPDATE
  name = VALUES(name),
  role = VALUES(role),
  is_verified = VALUES(is_verified);

-- 3. user_referrals
INSERT INTO user_referrals (user_id, referral_code, referred_by_user_id, referrer_bonus_credits, referee_bonus_credits)
SELECT u.id, 'DEMOSUP01', NULL, 0.00, 0.00 FROM users u WHERE u.email = 'demo.supporter@founded.app'
ON DUPLICATE KEY UPDATE referral_code = VALUES(referral_code);

INSERT INTO user_referrals (user_id, referral_code, referred_by_user_id, referrer_bonus_credits, referee_bonus_credits)
SELECT u.id, 'DEMOCRE01', NULL, 0.00, 0.00 FROM users u WHERE u.email = 'demo.creator@founded.app'
ON DUPLICATE KEY UPDATE referral_code = VALUES(referral_code);

INSERT INTO user_referrals (user_id, referral_code, referred_by_user_id, referrer_bonus_credits, referee_bonus_credits)
SELECT u.id, 'DEMOADM01', NULL, 0.00, 0.00 FROM users u WHERE u.email = 'demo.admin@founded.app'
ON DUPLICATE KEY UPDATE referral_code = VALUES(referral_code);

INSERT INTO user_referrals (user_id, referral_code, referred_by_user_id, referrer_bonus_credits, referee_bonus_credits)
SELECT u.id, 'AYESH01', (SELECT id FROM users WHERE email = 'demo.supporter@founded.app'), 20.00, 10.00
FROM users u WHERE u.email = 'ayesha.supporter@founded.app'
ON DUPLICATE KEY UPDATE referral_code = VALUES(referral_code);

-- 4. creator_subscriptions
INSERT INTO creator_subscriptions (user_id, plan, stripe_customer_id, stripe_subscription_id, status, plan_renews_at)
SELECT u.id, 'Free', NULL, NULL, 'inactive', NULL
FROM users u WHERE u.email = 'demo.creator@founded.app'
ON DUPLICATE KEY UPDATE plan = VALUES(plan);

-- 5. user_security_tokens (sample expired/completed verification token record)
INSERT INTO user_security_tokens (user_id, token_type, token_hash, expires_at, used_at)
SELECT u.id, 'email_verification', SHA2('sample-verified-token-demo', 256), DATE_ADD(NOW(), INTERVAL 1 DAY), NOW()
FROM users u WHERE u.email = 'ayesha.supporter@founded.app'
ON DUPLICATE KEY UPDATE used_at = VALUES(used_at);

-- 6. campaigns (8 approved campaigns from seedCampaigns.js)
INSERT INTO campaigns (
  creator_id, category_id, campaign_title, campaign_story, funding_goal,
  minimum_contribution, deadline, reward_info, campaign_image_url, amount_raised, status
)
SELECT
  (SELECT id FROM users WHERE email = 'demo.creator@founded.app'),
  (SELECT id FROM campaign_categories WHERE name = 'Technology'),
  'Open-Source Air Quality Sensors for Classrooms',
  'We''re building a low-cost, open-source air quality sensor kit that public schools can assemble themselves for under $15 per unit. The kits log CO2, particulate matter, and humidity, and feed the data into a free classroom dashboard so teachers can time window-opening breaks around pollution spikes. All hardware designs, firmware, and the dashboard code will be released under an open license so any school district can replicate the project without paying us anything.',
  1800.00, 10.00, DATE_ADD(NOW(), INTERVAL 52 DAY),
  'Backers get early access to the sensor firmware repo, a build-log newsletter, and their name listed in the open-source project credits.',
  'https://picsum.photos/seed/founded-tech/900/600', 640.00, 'approved'
WHERE NOT EXISTS (SELECT 1 FROM campaigns WHERE campaign_title = 'Open-Source Air Quality Sensors for Classrooms');

INSERT INTO campaigns (
  creator_id, category_id, campaign_title, campaign_story, funding_goal,
  minimum_contribution, deadline, reward_info, campaign_image_url, amount_raised, status
)
SELECT
  (SELECT id FROM users WHERE email = 'demo.creator@founded.app'),
  (SELECT id FROM campaign_categories WHERE name = 'Art'),
  'A Mural for the Riverside Underpass',
  'The pedestrian underpass connecting Riverside Park to the old mill district has been bare concrete for a decade. We''ve partnered with three local artists to design and paint a 120-foot mural depicting the neighborhood''s history — from the mill workers of the 1920s to today''s community gardens. Funds cover paint, scaffolding rental, and a small stipend for each artist so this doesn''t come entirely out of pocket.',
  1200.00, 5.00, DATE_ADD(NOW(), INTERVAL 38 DAY),
  'Every backer''s name goes on a small plaque at the mural''s entrance. $50+ backers get a signed print of the final design.',
  'https://picsum.photos/seed/founded-art/900/600', 305.00, 'approved'
WHERE NOT EXISTS (SELECT 1 FROM campaigns WHERE campaign_title = 'A Mural for the Riverside Underpass');

INSERT INTO campaigns (
  creator_id, category_id, campaign_title, campaign_story, funding_goal,
  minimum_contribution, deadline, reward_info, campaign_image_url, amount_raised, status
)
SELECT
  (SELECT id FROM users WHERE email = 'demo.creator@founded.app'),
  (SELECT id FROM campaign_categories WHERE name = 'Community'),
  'Rebuilding the Eastside Library Reading Room',
  'Eastside Community Library''s children''s reading room has had the same worn carpet and broken shelving since 1998. This campaign funds new shelving, floor repairs, and a small reading nook with cushioned seating, built and installed by volunteer carpenters from the neighborhood association. The library stays open and free to the public throughout construction.',
  2500.00, 10.00, DATE_ADD(NOW(), INTERVAL 45 DAY),
  'Backers get a shoutout on the library''s donor wall, and $25+ backers can dedicate a shelf plaque to someone of their choosing.',
  'https://picsum.photos/seed/founded-community/900/600', 1120.00, 'approved'
WHERE NOT EXISTS (SELECT 1 FROM campaigns WHERE campaign_title = 'Rebuilding the Eastside Library Reading Room');

INSERT INTO campaigns (
  creator_id, category_id, campaign_title, campaign_story, funding_goal,
  minimum_contribution, deadline, reward_info, campaign_image_url, amount_raised, status
)
SELECT
  (SELECT id FROM users WHERE email = 'demo.creator@founded.app'),
  (SELECT id FROM campaign_categories WHERE name = 'Health'),
  'Mobile Dental Clinic for Rural Villages',
  'We run a volunteer dental team that already treats patients for free two weekends a month, but we''re limited to wherever we can borrow a room. This campaign funds a used van conversion into a mobile dental unit — a portable chair, sterilization equipment, and basic diagnostic tools — so we can reach the three surrounding villages that currently have no dental access within 40km.',
  4000.00, 15.00, DATE_ADD(NOW(), INTERVAL 60 DAY),
  'Quarterly impact reports showing patients treated and villages reached. No physical rewards — every credit goes toward equipment.',
  'https://picsum.photos/seed/founded-health/900/600', 2150.00, 'approved'
WHERE NOT EXISTS (SELECT 1 FROM campaigns WHERE campaign_title = 'Mobile Dental Clinic for Rural Villages');

INSERT INTO campaigns (
  creator_id, category_id, campaign_title, campaign_story, funding_goal,
  minimum_contribution, deadline, reward_info, campaign_image_url, amount_raised, status
)
SELECT
  (SELECT id FROM users WHERE email = 'demo.creator@founded.app'),
  (SELECT id FROM campaign_categories WHERE name = 'Music'),
  'Debut Album With a 12-Piece Youth Orchestra',
  'Our youth orchestra has been rehearsing an original six-piece suite written by our 17-year-old composer-in-residence. This campaign covers three days of studio time, a sound engineer, and pressing the first run of physical CDs and vinyl. Every musician is under 19, and all proceeds after costs go back into instrument scholarships for next year''s members.',
  1500.00, 10.00, DATE_ADD(NOW(), INTERVAL 30 DAY),
  '$15+ gets a digital download on release day. $40+ gets a signed CD. $75+ gets a signed vinyl pressing (limited to 100).',
  'https://picsum.photos/seed/founded-music/900/600', 890.00, 'approved'
WHERE NOT EXISTS (SELECT 1 FROM campaigns WHERE campaign_title = 'Debut Album With a 12-Piece Youth Orchestra');

INSERT INTO campaigns (
  creator_id, category_id, campaign_title, campaign_story, funding_goal,
  minimum_contribution, deadline, reward_info, campaign_image_url, amount_raised, status
)
SELECT
  (SELECT id FROM users WHERE email = 'demo.creator@founded.app'),
  (SELECT id FROM campaign_categories WHERE name = 'Education'),
  'Coding Bootcamp Scholarships for First-Gen Students',
  'We run a 12-week evening coding bootcamp aimed at first-generation college students who can''t afford the $2,000 tuition most bootcamps charge. This campaign funds five full scholarships for the next cohort, covering tuition, a laptop loan program, and transit stipends so cost never becomes the reason someone drops out halfway through.',
  3000.00, 10.00, DATE_ADD(NOW(), INTERVAL 55 DAY),
  'Backers get a seat at the cohort''s final demo night (in-person or streamed) and a short bio in the program''s annual report.',
  'https://picsum.photos/seed/founded-education/900/600', 1475.00, 'approved'
WHERE NOT EXISTS (SELECT 1 FROM campaigns WHERE campaign_title = 'Coding Bootcamp Scholarships for First-Gen Students');

INSERT INTO campaigns (
  creator_id, category_id, campaign_title, campaign_story, funding_goal,
  minimum_contribution, deadline, reward_info, campaign_image_url, amount_raised, status
)
SELECT
  (SELECT id FROM users WHERE email = 'demo.creator@founded.app'),
  (SELECT id FROM campaign_categories WHERE name = 'Environment'),
  'Restoring Native Mangroves Along the Coast',
  'Storm surge erosion has stripped nearly two kilometers of coastline of its native mangrove cover over the last decade, threatening three fishing villages downstream. We''re organizing community planting days to restore 5,000 mangrove saplings this season, sourced from a native nursery, with local fishers paid a small stipend to help plant and monitor survival rates.',
  2200.00, 10.00, DATE_ADD(NOW(), INTERVAL 48 DAY),
  'Every $20 plants roughly 10 saplings. Backers receive GPS coordinates and a photo of their planting plot once it''s in the ground.',
  'https://picsum.photos/seed/founded-environment/900/600', 960.00, 'approved'
WHERE NOT EXISTS (SELECT 1 FROM campaigns WHERE campaign_title = 'Restoring Native Mangroves Along the Coast');

INSERT INTO campaigns (
  creator_id, category_id, campaign_title, campaign_story, funding_goal,
  minimum_contribution, deadline, reward_info, campaign_image_url, amount_raised, status
)
SELECT
  (SELECT id FROM users WHERE email = 'demo.creator@founded.app'),
  (SELECT id FROM campaign_categories WHERE name = 'Games'),
  'A Narrative Puzzle Game About Migration',
  'We''re a two-person studio building a short narrative puzzle game following a family''s journey across three generations of migration, told through environmental puzzles rather than dialogue trees. This campaign covers a composer for the original score and a narrative consultant with lived migration experience, so the story is handled with care rather than guesswork.',
  2000.00, 10.00, DATE_ADD(NOW(), INTERVAL 70 DAY),
  '$15+ gets a Steam key at launch. $35+ gets the key plus the digital soundtrack. $60+ adds your name to the credits'' supporter wall.',
  'https://picsum.photos/seed/founded-games/900/600', 430.00, 'approved'
WHERE NOT EXISTS (SELECT 1 FROM campaigns WHERE campaign_title = 'A Narrative Puzzle Game About Migration');

-- 7. contributions
INSERT INTO contributions (campaign_id, supporter_id, contribution_amount, status)
SELECT
  (SELECT id FROM campaigns WHERE campaign_title = 'Open-Source Air Quality Sensors for Classrooms' LIMIT 1),
  (SELECT id FROM users WHERE email = 'demo.supporter@founded.app'),
  50.00, 'approved'
WHERE NOT EXISTS (
  SELECT 1 FROM contributions
  WHERE supporter_id = (SELECT id FROM users WHERE email = 'demo.supporter@founded.app')
    AND campaign_id = (SELECT id FROM campaigns WHERE campaign_title = 'Open-Source Air Quality Sensors for Classrooms' LIMIT 1)
);

INSERT INTO contributions (campaign_id, supporter_id, contribution_amount, status)
SELECT
  (SELECT id FROM campaigns WHERE campaign_title = 'Rebuilding the Eastside Library Reading Room' LIMIT 1),
  (SELECT id FROM users WHERE email = 'ayesha.supporter@founded.app'),
  25.00, 'pending'
WHERE NOT EXISTS (
  SELECT 1 FROM contributions
  WHERE supporter_id = (SELECT id FROM users WHERE email = 'ayesha.supporter@founded.app')
    AND campaign_id = (SELECT id FROM campaigns WHERE campaign_title = 'Rebuilding the Eastside Library Reading Room' LIMIT 1)
);

-- 8. payments
INSERT INTO payments (user_id, credits, amount, transaction_id)
SELECT
  (SELECT id FROM users WHERE email = 'demo.supporter@founded.app'),
  500.00, 25.00, 'dummy_seed_001'
WHERE NOT EXISTS (SELECT 1 FROM payments WHERE transaction_id = 'dummy_seed_001');

-- 9. withdrawals
INSERT INTO withdrawals (
  creator_id, withdrawal_credit, withdrawal_amount, gross_amount, platform_fee,
  plan_at_withdrawal, payment_system, account_number, status
)
SELECT
  (SELECT id FROM users WHERE email = 'demo.creator@founded.app'),
  200.00, 9.00, 10.00, 1.00, 'Free', 'Stripe', 'acct_demo_creator_01', 'pending'
WHERE NOT EXISTS (
  SELECT 1 FROM withdrawals WHERE account_number = 'acct_demo_creator_01'
);

-- 10. notifications
INSERT INTO notifications (user_id, message, action_route, is_read)
SELECT
  (SELECT id FROM users WHERE email = 'demo.supporter@founded.app'),
  'Your contribution of 50 credits to Open-Source Air Quality Sensors for Classrooms was approved by Demo Creator',
  '/dashboard/supporter-home',
  FALSE
WHERE NOT EXISTS (
  SELECT 1 FROM notifications
  WHERE user_id = (SELECT id FROM users WHERE email = 'demo.supporter@founded.app')
);

-- 11. bookmarks
INSERT INTO bookmarks (user_id, campaign_id)
SELECT
  (SELECT id FROM users WHERE email = 'demo.supporter@founded.app'),
  (SELECT id FROM campaigns WHERE campaign_title = 'Open-Source Air Quality Sensors for Classrooms' LIMIT 1)
ON DUPLICATE KEY UPDATE updated_at = CURRENT_TIMESTAMP;

-- 12. campaign_comments
INSERT INTO campaign_comments (campaign_id, author_id, body)
SELECT
  (SELECT id FROM campaigns WHERE campaign_title = 'Open-Source Air Quality Sensors for Classrooms' LIMIT 1),
  (SELECT id FROM users WHERE email = 'demo.supporter@founded.app'),
  'Excited to see open-source classroom hardware! Will the schematics include BOM links?'
WHERE NOT EXISTS (
  SELECT 1 FROM campaign_comments
  WHERE campaign_id = (SELECT id FROM campaigns WHERE campaign_title = 'Open-Source Air Quality Sensors for Classrooms' LIMIT 1)
);

-- 13. comment_reactions
INSERT INTO comment_reactions (comment_id, user_id, reaction_type)
SELECT
  (SELECT id FROM campaign_comments ORDER BY id ASC LIMIT 1),
  (SELECT id FROM users WHERE email = 'demo.creator@founded.app'),
  'helpful'
ON DUPLICATE KEY UPDATE reaction_type = VALUES(reaction_type);

-- 14. campaign_updates
INSERT INTO campaign_updates (campaign_id, author_id, title, body)
SELECT
  (SELECT id FROM campaigns WHERE campaign_title = 'Open-Source Air Quality Sensors for Classrooms' LIMIT 1),
  (SELECT id FROM users WHERE email = 'demo.creator@founded.app'),
  'Prototype PCB Revision 2 Tested',
  'We finished testing revision 2 of the classroom sensor PCB across three pilot classrooms. CO2 calibration drift stayed under 2% over 14 days.'
WHERE NOT EXISTS (
  SELECT 1 FROM campaign_updates WHERE title = 'Prototype PCB Revision 2 Tested'
);

-- 15. creator_verifications
INSERT INTO creator_verifications (user_id, document_type, document_reference, status, reviewed_by_id, reviewed_at)
SELECT
  (SELECT id FROM users WHERE email = 'demo.creator@founded.app'),
  'national_id', 'KYC-DEMO-2026-001', 'verified',
  (SELECT id FROM users WHERE email = 'demo.admin@founded.app'),
  NOW()
ON DUPLICATE KEY UPDATE status = VALUES(status);

-- 16. reports
INSERT INTO reports (campaign_id, reporter_id, reason)
SELECT
  (SELECT id FROM campaigns WHERE campaign_title = 'A Narrative Puzzle Game About Migration' LIMIT 1),
  (SELECT id FROM users WHERE email = 'ayesha.supporter@founded.app'),
  'Requesting timeline clarification for milestone deliverables.'
WHERE NOT EXISTS (
  SELECT 1 FROM reports
  WHERE reporter_id = (SELECT id FROM users WHERE email = 'ayesha.supporter@founded.app')
);

-- 17. support_tickets
INSERT INTO support_tickets (user_id, subject, message, status)
SELECT
  (SELECT id FROM users WHERE email = 'demo.supporter@founded.app'),
  'Question about credit top-up receipt',
  'Where can I download my receipt after purchasing a credit bundle?',
  'in_progress'
WHERE NOT EXISTS (
  SELECT 1 FROM support_tickets WHERE subject = 'Question about credit top-up receipt'
);

-- 18. support_ticket_replies
INSERT INTO support_ticket_replies (ticket_id, author_id, message)
SELECT
  (SELECT id FROM support_tickets WHERE subject = 'Question about credit top-up receipt' LIMIT 1),
  (SELECT id FROM users WHERE email = 'demo.admin@founded.app'),
  'You can view all transaction IDs and purchase timestamps under Dashboard -> Payment History.'
WHERE NOT EXISTS (
  SELECT 1 FROM support_ticket_replies
  WHERE ticket_id = (SELECT id FROM support_tickets WHERE subject = 'Question about credit top-up receipt' LIMIT 1)
);

-- 19. contacts
INSERT INTO contacts (name, email, message)
SELECT
  'Local Community Organizer',
  'organizer@example.org',
  'Hello Founded team, we would love to onboard three neighborhood projects this quarter.'
WHERE NOT EXISTS (
  SELECT 1 FROM contacts WHERE email = 'organizer@example.org'
);

-- 20. audit_logs
INSERT INTO audit_logs (actor_user_id, actor_email, actor_role, action, target, details)
SELECT
  (SELECT id FROM users WHERE email = 'demo.admin@founded.app'),
  'demo.admin@founded.app',
  'Admin',
  'campaign_approve',
  '1',
  'Approved initial seeded campaign: Open-Source Air Quality Sensors for Classrooms'
WHERE NOT EXISTS (
  SELECT 1 FROM audit_logs WHERE action = 'campaign_approve' AND target = '1'
);
