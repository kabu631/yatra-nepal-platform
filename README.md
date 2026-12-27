# 🏔️ Yatra Nepal — Travel Booking & Expedition Platform

[![TypeScript](https://img.shields.io/badge/TypeScript-5.4-blue.svg?logo=typescript)](https://www.typescriptlang.org/)
[![Next.js](https://img.shields.io/badge/Next.js-15.5-black.svg?logo=next.js)](https://nextjs.org/)
[![NestJS](https://img.shields.io/badge/NestJS-11.2-red.svg?logo=nestjs)](https://nestjs.org/)
[![Prisma](https://img.shields.io/badge/Prisma-5.10-2D3748.svg?logo=prisma)](https://www.prisma.io/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-14+-336791.svg?logo=postgresql)](https://www.postgresql.org/)
[![Docker](https://img.shields.io/badge/Docker-Compose-2496ED.svg?logo=docker)](https://www.docker.com/)
[![Tests](https://img.shields.io/badge/Jest-21%20suites%20%7C%20215%20passed-brightgreen.svg?logo=jest)](https://jestjs.io/)

A production-ready, full-stack travel booking platform for Nepal — covering tour packages, trekking expeditions, flights, hotels, bus transport, cultural tours, and adventure experiences. Built with a high-performance **Next.js 15** frontend, a robust **NestJS 11** enterprise backend, **Prisma ORM**, and **PostgreSQL**.

---

## ✨ Features

### 🌍 Travel Marketplace & Unified Search
- **Multi-Category Catalog**: Curated listings for Trekking, Mountaineering Expeditions, Cultural & Heritage Tours, Jungle Safaris, Helicopter Tours, Domestic Flights, Hotels, and Tourist Buses.
- **Nationality-Tiered Pricing**: Automatic localized pricing for **Nepali Citizens (NPR)**, **SAARC Nationals (INR/NPR)**, and **International Travellers (USD)**.
- **Live Search & Filter Engine**: Filter by category, difficulty level, duration, destination region, departure date availability, and price range.
- **Smart Bundles & Add-ons**: Cross-sell hotel extensions, airport transfers, gear rentals, and porter insurance during the booking flow.

### 🛡️ Resilient Booking State Machine
- **Universal Travel Money Rule**: Guaranteed `SEARCH → HOLD → PAY → CONFIRM` flow:
  - Inventory is placed on temporary hold (`HELD`) with TTL expiration before payment is collected.
  - Upon successful payment verification, the external provider or inventory slot is `CONFIRMED`.
  - In the event of supplier confirmation failure post-payment, an automatic refund (`FAILED_AFTER_PAYMENT`) is initiated immediately.
- **Polymorphic Payments**: Direct integration with Nepal and international payment gateways:
  - **eSewa** (ePay v2 HMAC SHA256)
  - **Khalti** (EPAY v2)
  - **ConnectIPS** (tokenized bank transfers)
  - **Stripe** (global debit/credit card checkout)

### 📊 Comprehensive Admin & Operator Portal (`/admin`)
- **Dashboard & Analytics**: Live revenue charts, conversion funnels, booking counts, and status breakdowns.
- **Catalog & Inventory Management**: Create and configure trips, itineraries, included/excluded perks, gear checklists, and future departure schedules.
- **External Services**: Dedicated management for Flights, Hotels, and Bus routes with supplier commission controls.
- **Supplier & Operator Directory**: Track vendor contacts, payout terms, and performance.
- **Visual Image & Hero Manager**: Dynamic homepage hero carousel editor with instant Next.js revalidation.
- **CMS & Travel Journal**: Rich-text blog editor, SEO metadata customization, and legal policy managers (Terms, Privacy, Refund, Cookies).
- **Reviews & Ratings Moderation**: User rating submissions, verified buyer badges, and comment moderation.
- **Promo Codes & Discounts**: Percentage or fixed-amount vouchers with usage caps and expiry constraints.

### 👤 Customer Experience & PWA
- **Customer Dashboard**: Real-time booking tracking, downloadable itineraries, and payment receipts.
- **Loyalty Program**: Reward points earned on confirmed bookings and redeemable for checkout discounts.
- **Wishlist & Saved Trips**: Local and account-synced wishlists.
- **Progressive Web App (PWA)**: Installable on iOS/Android/Desktop with service worker offline page fallback.
- **Strict Data Privacy**: GDPR-compliant cookie consent preferences and Google Analytics 4 gatekeeping.

---

## 🏗️ Architecture & Monorepo Structure

```
yatra-nepal/
├── apps/
│   ├── web/                    # Next.js 15 App Router Frontend
│   │   ├── src/app/            # App router pages: (public), admin, api routes
│   │   ├── src/components/     # Reusable UI, admin components, and layouts
│   │   ├── src/context/        # Nationality, auth, and state contexts
│   │   ├── src/lib/            # Client utilities, API client, SEO, and validation
│   │   └── public/             # Static assets, PWA manifest, and offline service worker
│   │
│   └── api/                    # NestJS 11 Modular REST Backend
│       ├── prisma/             # Schema definitions, migrations, and seed scripts
│       ├── src/catalog/        # Tours, flights, hotels, buses, and bundles
│       ├── src/bookings/       # State machine, availability, and hold logic
│       ├── src/payments/       # eSewa, Khalti, ConnectIPS, and Stripe providers
│       ├── src/suppliers/      # Supplier adapter abstractions and mock providers
│       ├── src/hero/           # Hero banners and image upload pipeline
│       ├── src/mail/           # Nodemailer notification service (booking & auth)
│       ├── src/settings/       # Dynamic site configuration and contact details
│       └── src/auth/           # JWT, Argon2/Bcrypt hashing, and RBAC guards
│
├── packages/
│   └── shared/                 # Shared TypeScript interfaces, DTOs, and enums (@yatra/shared)
│
├── docker-compose.yml          # Multi-container deployment (Web + API + PostgreSQL)
├── DEPLOYMENT.md               # Detailed production deployment guide
└── CLAUDE.md                   # AI pair-programming architecture context
```

---

## 🚀 Getting Started

### Prerequisites
- **Node.js**: `v20.0.0` or higher
- **npm**: `v10.0.0` or higher
- **PostgreSQL**: `v14` or higher (or run via Docker)

### 1. Installation
Clone the repository and install all workspace dependencies (this also builds the `@yatra/shared` package):

```bash
git clone https://github.com/kabu631/yatra-nepal.git
cd yatra-nepal
npm install
```

### 2. Environment Configuration
Copy the example environment files for both apps:

```bash
# API environment
cp apps/api/.env.example apps/api/.env

# Web environment
cp apps/web/.env.example apps/web/.env.local
```

Key environment variables to configure in `apps/api/.env`:
- `DATABASE_URL`: PostgreSQL connection string (e.g., `postgresql://yatra:password@localhost:5432/yatra_nepal?schema=public`)
- `JWT_SECRET`: Secret key for authentication tokens (`openssl rand -base64 48`)
- `REVALIDATE_SECRET`: Shared secret between API and Web for instant on-demand cache purges
- `ENABLE_FAKE_PAYMENTS=true` *(for local development without live gateway credentials)*
- `ENABLE_MOCK_SUPPLIERS=true` *(for mock flight/hotel/bus searches)*

### 3. Database Migration & Seeding
Deploy database migrations, seed initial sample trips, categories, and an administrator account:

```bash
cd apps/api
npx prisma migrate deploy
npx prisma db seed
cd ../..
```

*(Optional)* Seed future departure dates for testing package availability:
```bash
npm run db:demo-departures --workspace=api
```

Default administrator credentials created by the seed:
- **Email**: `admin@yatranepal.com`
- **Password**: `Admin1234!` (change immediately after first login)

### 4. Running the Development Servers
Start both the backend and frontend in separate terminals:

```bash
# Terminal 1: NestJS API (runs on http://localhost:4000)
npm run dev:api

# Terminal 2: Next.js Frontend (runs on http://localhost:3000)
npm run dev:web
```

Access the web portal at **http://localhost:3000** and the admin dashboard at **http://localhost:3000/admin**.

---

## 🐳 Docker Compose Quickstart

To run the entire stack (PostgreSQL, NestJS API, and Next.js Frontend) using Docker:

1. Copy the root environment file:
   ```bash
   cp .env.example .env
   ```
2. Generate secure random secrets for `POSTGRES_PASSWORD`, `JWT_SECRET`, and `REVALIDATE_SECRET` in `.env`.
3. Build and launch containers:
   ```bash
   docker compose up --build -d
   ```
4. Check running services:
   ```bash
   docker compose ps
   ```

---

## 🧪 Testing, Linting & Type-Checking

The project enforces strict code quality and comprehensive test coverage across all workspaces:

```bash
# Run backend Jest test suite (21 suites, 215 tests)
npm test --workspace=api

# Run test suite in watch mode
npm run test:watch --workspace=api

# Frontend TypeScript type check
npm run typecheck --workspace=web

# Lint all packages and apps (ESLint)
npm run lint

# Build production bundles
npm run build:api
npm run build:web
```

---

## 🔒 Security & Data Integrity Standards

1. **Integer Money Storage**: All prices and monetary amounts are stored as integers representing the smallest currency unit (e.g., paisa for NPR/INR, cents for USD) alongside an ISO currency code to eliminate floating-point discrepancies.
2. **Server-Side Verification**: All payment gateway callbacks and webhooks are validated cryptographically on the server before mutating booking states.
3. **UTC Timestamps**: All database records and departure schedules are stored in UTC and formatted on the client.
4. **Content Security & Sanitization**: User-generated reviews and CMS content are sanitized using `sanitize-html` and served behind strict HTTP headers configured via `helmet`.
5. **On-Demand ISR**: Cache revalidation between NestJS and Next.js is signed and verified via `REVALIDATE_SECRET`.

---

## 📖 Deployment

For step-by-step production deployment instructions, cloud platform guides (Vercel, Railway, Coolify, or VPS Docker Compose), and pre-launch security checklists, see **[DEPLOYMENT.md](DEPLOYMENT.md)**.

---

## 📄 License

All rights reserved. The code is published for viewing only.
