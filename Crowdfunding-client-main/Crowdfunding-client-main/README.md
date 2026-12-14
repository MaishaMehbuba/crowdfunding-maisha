# Founded — Client

The React frontend for **Founded**, a ledger-simple crowdfunding platform where supporters pledge credits, creators launch campaigns, and every contribution is tracked transparently from pledge to payout.

**Live site:** _add your Vercel URL here_
**Server repo:** _add your server GitHub repo link here_
**Admin email:** `demo.admin@founded.app`
**Admin password:** `Demo@1234`

## Features

- Light & dark mode with a persistent toggle
- Email/password authentication + Google Sign-In, with reload-safe private routes and silent access-token refresh
- Role-based dashboards for **Supporter**, **Creator**, and **Admin**, each with its own sidebar, stats, and permissions
- Credit-based pledging, Stripe-powered credit purchases (with a dummy-payment fallback), and a Stripe subscription billing page for creators
- Campaign lifecycle UI: browse, search, filter, sort, paginate, contribute, report, and review
- Admin analytics dashboard with live charts (Recharts) sourced from real aggregation data
- Animated, 8-section homepage (Swiper carousel, Framer Motion scroll reveals, FAQ accordion, newsletter CTA)
- Floating notification popup, referral system, editable profile, forgot/reset password flow, email verification
- Fully responsive across mobile, tablet, and desktop
- SEO: per-page meta tags (`react-helmet-async`), `robots.txt`, `sitemap.xml`, optional Google Analytics

## Tech Stack

React (Vite) · React Router · Tailwind CSS · Framer Motion · Swiper · Recharts · Firebase Auth (Google) · Stripe.js · Axios · React Hot Toast

## Getting Started

```bash
npm install
cp .env.example .env   # fill in the values below
npm run dev
```

The app runs at `https://crowdfunding-theta-eight.vercel.app/`.

### Environment Variables

| Variable | Required | Where to get it |
|---|---|---|
| `VITE_API_URL` | Yes | The server's URL (`https://crowdfunding-server-31gv.onrender.com` locally) |
| `VITE_FIREBASE_API_KEY` | Yes | Firebase Console → Project settings → Your apps → Web app |
| `VITE_FIREBASE_AUTH_DOMAIN` | Yes | Same as above |
| `VITE_FIREBASE_PROJECT_ID` | Yes | Same as above |
| `VITE_FIREBASE_STORAGE_BUCKET` | Yes | Same as above |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | Yes | Same as above |
| `VITE_FIREBASE_APP_ID` | Yes | Same as above |
| `VITE_STRIPE_PUBLISHABLE_KEY` | No | Stripe Dashboard → Developers → API keys |
| `VITE_IMGBB_API_KEY` | No | [api.imgbb.com](https://api.imgbb.com) → Get API Key |
| `VITE_GA_ID` | No | Google Analytics → Admin → Data Streams → Web |

> Google Sign-In requires enabling the Google provider under Firebase Console → Authentication → Sign-in method, **and** adding your deployed domain under Authentication → Settings → Authorized domains.

## Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the Vite dev server |
| `npm run build` | Production build to `dist/` |
| `npm run preview` | Preview the production build locally |

## Project Structure

```
src/
├── api/            # Axios instance with auth + silent refresh interceptor
├── components/     # Reusable UI (cards, meters, forms, skeletons)
├── context/         # Auth and Theme context providers
├── firebase/        # Firebase config (Google Sign-In)
├── layouts/          # MainLayout (public pages) and DashboardLayout (role-based)
├── pages/            # Public pages (Home, Explore, About, Blog, etc.)
│   └── dashboard/     # Role-specific dashboard pages
└── routes/            # PrivateRoute / RoleRoute guards
```

## Deployment (Vercel)

1. Import this repo at [vercel.com/new](https://vercel.com/new) — framework preset **Vite** is auto-detected.
2. Add every variable from `.env.example` under Project Settings → Environment Variables, pointing `VITE_API_URL` at your deployed server.
3. `vercel.json` already handles SPA rewrites so refreshing a route like `/dashboard/my-campaigns` doesn't 404.
4. After deploying, add the Vercel domain to Firebase Console → Authentication → Settings → Authorized domains, or Google Sign-In will fail.

## Notes

- All role-based UI gating is a convenience — the actual authorization is enforced server-side on every request.
- If Stripe or imgBB keys are left blank, the app falls back gracefully (dummy payments, manual image URL entry) rather than breaking.
