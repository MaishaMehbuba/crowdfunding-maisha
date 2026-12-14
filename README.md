# Founded — Full-Stack Crowdfunding Platform (React + Express + MySQL)

A full-stack crowdfunding platform featuring Supporter credit pledges, Creator campaign & payout management, Stripe payments and Pro subscriptions, real-time Socket.IO notifications/discussions, and an Admin moderation & analytics dashboard backed by a normalized **20-table MySQL 8+ relational database**.

## Repository Structure

- `frontend/` — React 19 + Vite + Tailwind CSS frontend
- `backend/` — Node.js + Express + `mysql2` + Socket.IO backend
- `backend/database/` — `schema.sql`, `seed.sql`, `ERD.md`, and migration notes

## Quick Start

1. **Database Setup (MySQL 8+):**
   ```bash
   mysql -u root -p < backend/database/schema.sql
   mysql -u root -p < backend/database/seed.sql
   ```
2. **Backend Setup:**
   ```bash
   cd backend
   cp .env.example .env
   npm install
   npm run dev
   ```
3. **Frontend Setup:**
   ```bash
   cd frontend
   cp .env.example .env
   npm install
   npm run dev
   ```

See [backend/README.md](./backend/README.md) for full database architecture, ER diagram, API documentation, and troubleshooting.
