# Database Migrations Guide

This directory stores SQL schema definitions and future incremental database migrations for the **Founded** crowdfunding platform (MySQL 8+).

## Initial Setup

1. Run `../schema.sql` to create the `crowdfunding` database and all 20 normalized InnoDB tables.
2. Run `../seed.sql` (or use `npm run seed` and `npm run seed:campaigns`) to populate categories, demo accounts, and sample records.

## Adding New Migrations

When evolving the schema after initial deployment:

1. Create sequentially numbered SQL files in this folder, e.g.:
   - `001_initial_schema.sql`
   - `002_add_campaign_milestones.sql`
2. Keep each migration idempotent where possible and wrap structural + data updates in a transaction if modifying data.
3. Update `../schema.sql` and `../ERD.md` so fresh installations and documentation stay synchronized.
