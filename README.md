# Waleed Watches — Premium Watch Store

A complete, production-ready luxury e-commerce store for watches: customer storefront,
customer accounts, and a secure manager/admin dashboard — built on Next.js 15 (App Router),
SQLite (better-sqlite3), JWT cookie auth, and Tailwind CSS.

![Stack](https://img.shields.io/badge/Next.js%2015-App%20Router-black) ![DB](https://img.shields.io/badge/SQLite-better--sqlite3-blue)

## Quick start

```bash
npm install
cp .env.example .env.local   # then set a strong JWT_SECRET
npm run seed                 # (re)build the demo database — safe to re-run
npm run dev                  # http://localhost:3000
```

Production:

```bash
npm run build
npm start
```

### Demo credentials

| Role     | Email                  | Password        |
| -------- | ---------------------- | --------------- |
| Admin    | `admin@waleedwatches.com`  | `Admin@1234`    |
| Customer | `sara.khan@example.com`| `Customer@123`  |

Admin login: **/admin/login** · Storefront: **/**

## Features

### Customer storefront

- **Homepage** — hero, featured collections, best sellers, new arrivals, countdown offers,
  why-us, testimonials, newsletter. Sections can be toggled from Admin → Content.
- **Shop** — search, brand/category/gender/type/color/price/rating/stock filters, sorting,
  pagination; filter state kept in the URL.
- **Product page** — gallery with click-to-zoom, colour/size selection, stock-aware add to
  cart, tabs (description / specs / reviews), verified reviews with rating breakdown,
  related products.
- **Cart** — persistent (localStorage), quantity edits, coupon codes
  (`WELCOME10`, `LUXE200`, `FLASH25`), free-shipping threshold, live totals.
- **Checkout** — COD + bank transfer, server-side validation, stock checks,
  **duplicate-order protection** via a client token, unique order numbers (`WS-YYYYMMDD-XXXX`).
- **Order tracking** — public `/track` with a status timeline.
- **Accounts** — register/login, profile, password change, addresses CRUD, order history with
  cancel-while-pending, wishlist, notifications, reviews.
- **Extras** — live search, compare (up to 4), recently-viewed carousel, WhatsApp button,
  light/dark mode, framer-motion animations, fully responsive.

### Admin dashboard (`/admin`)

- **Dashboard** — revenue/orders/products/customers KPIs, 14-day sales chart, order-status
  donut, top products, recent orders, low-stock alerts (Recharts).
- **Products** — full CRUD: multi-image upload (or URL paste), prices/discounts, stock +
  low-stock threshold, colours/sizes/specs, category assignment, Featured/New/Best-Seller/
  active flags, search + filters + pagination. Changes appear on the storefront immediately.
- **Orders** — list with search/status/payment filters, status pipeline
  (Pending → Confirmed → Processing → Shipped → Delivered, plus cancel/reject),
  confirmation dialogs, carrier/tracking updates, printable invoice, **CSV export**.
- **Customers** — list + detail (orders, addresses, reviews), suspend/activate, admin-initiated
  password reset.
- **Coupons** — full CRUD with min-subtotal, window, usage limits, activation.
- **Content** — promo banners, testimonials, contact inbox, newsletter subscribers.
- **Settings** — store info, announcement, shipping (flat fee + free threshold), tax %,
  payment methods + bank details, homepage section toggles, social links.
- **Profile** — name + password change.

### Security

- Passwords hashed with **bcryptjs** (cost 12) — never stored in plain text.
- JWT sessions in an **httpOnly** cookie (`ws_session`, 7-day expiry, HS256); secrets come
  from `JWT_SECRET` env var (a dev fallback is used only when unset).
- Role-based middleware: `/admin` and `/api/admin/*` require an `admin` session;
  `/account` requires login; customer APIs scope to the session user.
- Zod validation on every API body; consistent JSON error responses; prepared statements
  everywhere (SQL-injection safe); upload endpoint restricted to authenticated admins.

## Environment

`.env.example` documents all variables:

```bash
JWT_SECRET=...            # required in production — any long random string
DATABASE_URL=./data/store.db   # optional, defaults to ./data/store.db
```

## Scripts

| Command              | What it does                                   |
| -------------------- | ---------------------------------------------- |
| `npm run dev`        | Dev server on 0.0.0.0:3000                     |
| `npm run build`      | Production build                               |
| `npm start`          | Serve the production build                     |
| `npm run seed`       | Seed/refresh the demo database (non-destructive) |
| `npm run seed:force` | Wipe and re-seed the database                  |
| `npm run db:reset`   | Delete the DB file, recreate, and seed         |
| `npm run variants`   | Regenerate the colourway product photos        |

## Project structure

```
src/
├── app/
│   ├── (store)/          # storefront pages: /, /shop, /product/[slug], /cart,
│   │                     #   /checkout, /account/*, /wishlist, /compare, /track, ...
│   ├── admin/            # dashboard, products, orders (+invoice), customers,
│   │                     #   coupons, content, settings, profile, login
│   └── api/              # REST routes: auth, products, categories, cart/checkout,
│                         #   coupons, orders, account/*, admin/*, upload, newsletter
├── components/           # storefront + admin UI (client components)
├── lib/                  # db, schema, seed, auth/jwt, validation, settings,
│                         #   product queries, coupons, formatting
└── middleware.ts         # route protection (admin / account / guest redirects)
public/products/          # product photography (AI-generated studio shots)
data/                     # SQLite database + uploads (git-ignored)
```

## API overview

- `POST /api/auth/register|login|logout`, `GET /api/auth/me`
- `GET /api/products` (filters: `q, brand, category, gender, type, color, minPrice,
  maxPrice, inStock, minRating, sort, page, limit, flag, activeOnly, ids`),
  `GET /api/products/[slug]`, `GET /api/products/search`, `GET /api/products/[slug]/reviews`
- `POST /api/checkout` → `{ clientToken, items, couponCode?, customer, address,
  paymentMethod }` — idempotent per `clientToken`, `409` on insufficient stock
- `GET /api/orders/track?number=WS-...`
- `GET/POST/PATCH/DELETE /api/account/{profile,password,addresses,wishlist,orders,notifications,reviews}`
- `GET/POST/PATCH/DELETE /api/admin/{stats,products,orders,customers,coupons,banners,
  testimonials,notifications,settings,profile}` · `GET /api/admin/orders/export`
- `POST /api/upload` (multipart `files`, admin only) · `GET /api/uploads/[...path]`

## Tech stack

Next.js 15 (App Router, RSC, Route Handlers) · React 19 · TypeScript (strict) ·
Tailwind CSS 3 (class dark mode) · framer-motion · Recharts · Lucide icons ·
better-sqlite3 · bcryptjs · jose (JWT) · zod · sharp (image tooling) · fontsource (Playfair Display + Inter)
