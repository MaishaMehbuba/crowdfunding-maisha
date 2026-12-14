# Founded — Full-Stack Crowdfunding Platform (React + Express + MySQL)

A full-stack crowdfunding platform featuring Supporter credit pledges, Creator campaign & payout management, Stripe payments and Pro subscriptions, real-time Socket.IO notifications/discussions, and an Admin moderation & analytics dashboard backed by a normalized **20-table MySQL 8+ relational database**.

## Repository Structure

- `Crowdfunding-client-main/Crowdfunding-client-main/` — React 19 + Vite + Tailwind CSS frontend
- `Crowdfunding-server-main/Crowdfunding-server-main/` — Node.js + Express + `mysql2` + Socket.IO backend
- `Crowdfunding-server-main/Crowdfunding-server-main/database/` — `schema.sql`, `seed.sql`, `ERD.md`, and migration notes

## Quick Start

1. **Database Setup (MySQL 8+):**
   ```bash
   mysql -u root -p < Crowdfunding-server-main/Crowdfunding-server-main/database/schema.sql
   mysql -u root -p < Crowdfunding-server-main/Crowdfunding-server-main/database/seed.sql
   ```
2. **Backend Setup:**
   ```bash
   cd Crowdfunding-server-main/Crowdfunding-server-main
   cp .env.example .env
   npm install
   npm run dev
   ```
3. **Frontend Setup:**
   ```bash
   cd Crowdfunding-client-main/Crowdfunding-client-main
   cp .env.example .env
   npm install
   npm run dev
   ```

See [Crowdfunding-server-main/Crowdfunding-server-main/README.md](./Crowdfunding-server-main/Crowdfunding-server-main/README.md) for full database architecture, ER diagram, API documentation, and troubleshooting.
